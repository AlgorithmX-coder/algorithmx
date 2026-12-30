import type { EvidenceDoc, ExtensionDef, LogLine } from "./types";

/* Module 6 Extension: "On Air".
 *
 * Same topic as Module 6, Cross-Site Scripting: the browser runs whatever
 * the page's HTML holds, stored and reflected XSS, event handlers that run
 * with no <script> tag (so blocklists fail), output encoding as the fix,
 * and HttpOnly and a Content-Security-Policy as the backups. Nothing new is
 * taught. In Module 6 the learner built the payloads; here they work the
 * defender's side: read the page the server sent, decide whose browser a
 * saved post reaches from a teammate's run notes, sort the developer's
 * suggested changes, and write the finding. The only test post is the
 * module's own harmless one, which calls the range's report() collector
 * with a word. Saltmarsh Radio is made up, on .range hosts.
 *
 * Fact table (every part is written from this; nothing relies on anything
 * the learner cannot see on screen at that moment):
 *   Client: Saltmarsh Radio. Contact: Femi Adeyemi, Station Manager.
 *     Developer: Nell. Teammate: Jonah, who ran the tests.
 *   Scope (Femi's email): the staging copy, staging.saltmarshradio.range:
 *     the request wall, the show search and the DJ pages; post only as the
 *     test listener tester01; every test post harmless, calling report()
 *     and nothing else, never sending anything off the range; Femi will
 *     open the wall once as admin, as agreed. Out: the live site
 *     saltmarshradio.range.
 *   The page (12 lines, 4 problems): 02 the session cookie has no
 *     HttpOnly; 06 tester01's name arrived encoded (safe); 07 tester01's
 *     test post is a live <img onerror> tag; 09 the search for <b>rain</b>
 *     came back bold; 12 the comment says posts are only cleaned of
 *     <script> tags.
 *   Jonah's notes (all posts as tester01; run 2 is Femi, signed in as
 *     admin): run 1 tester01 opened the wall, report() got
 *     "tester01"; run 2 Femi opened the wall as admin, report() got
 *     "tester01" in Femi's browser; run 3 a search link for <b>rain</b>
 *     opened by tester01 showed rain in bold; nothing left the range and
 *     no session was collected; the test post was deleted after run 2.
 *   Nell's eight changes: two fix it, three back it up, three do not hold. */

const PAGE: LogLine[] = [
  { time: "01", text: "HTTP/1.1 200 OK", note: "The status line: the wall loaded. Nothing wrong here." },
  {
    time: "02",
    text: "Set-Cookie: session=lst-4c19a2; Path=/; Secure",
    rule: "Cookie scripts can read",
    note: "The session cookie has no HttpOnly flag, so any script running on the page, the station's or an injected one, can read it.",
    clue: "Read the flags this cookie carries, and the one it is missing.",
  },
  { time: "03", text: "Content-Type: text/html; charset=utf-8", note: "Says the body is a web page. Every page sends this." },
  { time: "04", text: "<h1>Tonight's requests</h1>", note: "The wall's heading, written by the station." },
  { time: "05", text: "<p class=\"req\">Play some jazz please! <span class=\"from\">from: Ada</span></p>", note: "An ordinary request, plain text. Nothing wrong here." },
  {
    time: "06",
    text: "<p class=\"req\">Any Bowie? <span class=\"from\">from: &lt;i&gt;tester01&lt;/i&gt;</span></p>",
    note: "tester01 put a tag in the name too, but this line is fine. Jonah asks why next, so look at how its tag is written, beside the one on line 07.",
  },
  {
    time: "07",
    text: "<p class=\"req\"><img src=x onerror=report('tester01')> <span class=\"from\">from: tester01</span></p>",
    rule: "Post shown as HTML",
    note: "tester01's test post went into the page as a live tag, so the browser runs its onerror for everyone who opens the wall.",
    clue: "Look at how this tag is written, beside the one in the name on line 06. Which would the browser act on?",
  },
  { time: "08", text: "<form action=\"/search\"><input name=\"q\"></form>", note: "The show search box. A form on its own is fine." },
  {
    time: "09",
    text: "<p>Results for <b>rain</b>: 3 shows</p>",
    rule: "Search shown as HTML",
    note: "tester01 searched for <b>rain</b>, and the words came back as live HTML: rain in bold. A search link with a script in it would run for whoever opened it.",
    clue: "Did the browser print the tags tester01 searched for, or act on them?",
  },
  { time: "10", text: "<script src=\"/js/player.js\"></script>", note: "The station's own player script, from its own address. A page is meant to run its own scripts." },
  { time: "11", text: "<div class=\"dj-bio\">Kemi spins soul and funk. <a href=\"/shows/kemi\">Her shows</a></div>", note: "A DJ bio written by station staff, with a link. Nothing wrong here." },
  {
    time: "12",
    text: "<!-- posts are cleaned by stripScripts() before saving: removes <script> tags -->",
    rule: "Blocklist, not a fix",
    note: "The only defence on posts is a filter that removes <script> tags. Line 07 runs with no <script> tag at all.",
    clue: "Read what the cleaning removes, then look at what line 07 uses instead.",
  },
];

const PAGE_DOC: EvidenceDoc = {
  tag: "PAGE",
  via: "GET /wall · staging.saltmarshradio.range",
  title: "The request wall, as the server sent it",
  lines: PAGE.map((l) => `${l.time}  ${l.text}`),
};

const NOTES: EvidenceDoc = {
  tag: "RUN NOTES",
  via: "Jonah's notes · staging.saltmarshradio.range",
  title: "Test runs: tester01 in runs 1 and 3, Femi as admin in run 2",
  lines: [
    "Run 1 · tester01 posted the test post on line 07, then opened the wall: report() received \"tester01\"",
    "Run 2 · Femi opened the wall from the staff laptop, signed in as admin, as agreed: report() received \"tester01\" again, from Femi's browser",
    "Run 3 · tester01 opened a search link for <b>rain</b>: the results showed rain in bold",
    "Nothing was sent off the range, and no session was collected. The test post was deleted after run 2.",
  ],
};

export const EXT06: ExtensionDef = {
  moduleNo: 6,
  title: "On Air",
  minutes: 40,
  pitch: "A harder job on the cross-site scripting you just learned.",
  solidify: "Work a cross-site scripting job from the defender's side: read the page the server sent, decide whose browser a saved post reaches, sort the real fix from the backups and the filters, and write the finding.",
  topics: "how the browser trusts the page, stored and reflected XSS, event handlers, output encoding, HttpOnly and CSP",
  client: "Saltmarsh Radio",
  target: "staging.saltmarshradio.range (request wall, show search, DJ pages; staging only)",
  brief:
    "In Module 6 you got your own code running in Northwind's pages. This time you work from the defender's side. Saltmarsh Radio, a community station, opens its listener site next month: a request wall, a show search and DJ pages. Jonah, on your team, posted the module's harmless test post as the test listener and ran it with Femi watching. Read the page the server sent for output encoding and where it is missing, decide whose browser the post reached, sort Nell's changes, and write the finding for Femi.",
  briefTerm: {
    term: "output encoding",
    definition: "Turning characters like < and > into harmless display versions when putting what someone typed on a page, so the browser prints a tag as text instead of acting on it.",
  },
  source: {
    from: "From: Femi Adeyemi, Station Manager, Saltmarsh Radio",
    body: "Our new listener site goes live next month: a request wall where listeners post song requests, a show search and pages for our DJs. Please test the staging copy at staging.saltmarshradio.range first. Post only as the test listener tester01, and keep every test post harmless: it may call the range's report() collector and nothing else, and must never send anything off the range. I will open the wall once as admin while you watch, so you can see what staff would see. Stay off the live site at saltmarshradio.range. Nell, our developer, will make the fixes. Send me the finding when you are done.",
  },
  stages: [
    {
      title: "Read the page",
      minutes: 9,
      summary: "Read the request wall exactly as the server sent it, flag every problem and name it, and answer Jonah's question about the name.",
      goal: "Stage 1 · Read the page. This is the request wall exactly as the server sent it, after tester01's test posts, and after tester01 typed <b>rain</b>, tags and all, into the show search. Flag every line with a problem and name it, then answer Jonah.",
      parts: [
        {
          kind: "log",
          id: "page",
          title: "The request wall, as sent",
          file: "GET /wall · staging.saltmarshradio.range",
          window: "the headers, then the page",
          rules: ["Post shown as HTML", "Search shown as HTML", "Cookie scripts can read", "Blocklist, not a fix"],
          terms: { rule: "problem", ruleLabel: "what is wrong:", slips: "problems", source: "the page" },
          lines: PAGE,
          hints: [
            "For each line ask: is what a listener typed printed as text, or left as live HTML the browser will act on? Compare the name on line 06 with the post on line 07, and read the cookie's flags.",
            "Check the cookie's flags against the ones Module 6 taught you. Then look for angle brackets a listener could have typed: are they still < and >, or were they changed into something the browser prints? Read the comment at the bottom as well.",
          ],
          solved: "Four problems, and one line that only looks like another: the name on line 06 is fine.",
        },
        {
          kind: "pick",
          id: "name",
          title: "Jonah's question",
          prompt: "Jonah says: \"Line 06 has a tag in it too, the <i> in tester01's name. Why is that one fine, when the tag on line 07 is a problem?\" What do you tell him?",
          options: [
            { text: "An <i> tag only makes words slanted, so it can do no harm. An <img> tag can load things, so that is the kind Nell has to keep off the page", reason: "The <b> on line 09 only makes words bold, and it is still a problem. What matters is whether the browser acts on a listener's tag, not which tag it is." },
            { text: "stripScripts() cleaned the name before it was saved, and it missed the post", reason: "The comment on line 12 says it cleans posts, and it only removes <script> tags. The tag in the name is still there, written another way." },
            {
              text: "The name arrived encoded as &lt;i&gt;, so the browser prints it as text. Point Nell at it: the posts need the same",
              correct: true,
              reason: "The fix already works on the name field. The posts and the search need what the name already has.",
            },
          ],
          hints: [
            "Look closely at how the <i> is written on line 06, and how the <img> is written on line 07.",
            "Compare the characters one by one. Which line has a real < and >, and which has something else in their place? Then ask which one the browser would treat as a tag.",
          ],
        },
      ],
    },
    {
      title: "Judge who it reaches",
      minutes: 7,
      summary: "Read Jonah's run notes beside the page, decide which claims they prove, and answer Nell about her filter.",
      goal: "Stage 2 · Judge who it reaches. Jonah ran the test post and the search link, with Femi opening the wall once as agreed. Pick the claims the page and the notes really prove, then answer Nell.",
      parts: [
        {
          kind: "pickAll",
          id: "reach",
          title: "What the runs prove",
          prompt: "Six claims for the finding. The page and Jonah's notes are above them. Pick every one the evidence proves.",
          docs: [NOTES, PAGE_DOC],
          options: [
            { text: "A saved post runs as code for everyone who opens the wall, staff included", correct: true, reason: "Run 2: the same post ran in Femi's browser while Femi was signed in as admin." },
            { text: "Femi's admin session was stolen", reason: "Run 2 collected only the word tester01, and no session was collected. The cookie could be read, but nothing took it." },
            { text: "The search puts a visitor's words on the page as live HTML", correct: true, reason: "Line 09 and run 3: the search words came back as live HTML, rain in bold." },
            { text: "The station's own player script is a risk", reason: "player.js on line 10 is the station's own script, from its own address." },
            { text: "A script on the page could read the session cookie", correct: true, reason: "Line 02: the cookie has no HttpOnly flag." },
            { text: "Listener names are shown as live HTML too", reason: "Line 06: the name arrived encoded and was printed as text." },
          ],
          hints: [
            "A claim needs a line of the page or a run in the notes that shows it. Could is not did: a cookie that can be read is not one that was taken.",
            "Find a run or a page line for each claim. Read what each run says was received and from whom, and the note at the end about what was not collected. Then check whose script player.js is and how line 06 shows a name.",
          ],
        },
        {
          kind: "pick",
          id: "filter",
          title: "Nell's filter",
          prompt: "Nell says: \"Easy. I will add onerror to stripScripts(), next to <script>. Then posts are safe.\" What do you tell her?",
          options: [
            {
              text: "That is another blocklist: other tags fire other events, such as an <svg> running onload, and odd capitals slip past. Print posts as text instead, as the name already is",
              correct: true,
              reason: "A filter chases words; encoding removes the whole problem at once.",
            },
            { text: "Good idea: onerror is the only event that matters", reason: "Many events run code: onload, onclick and more. The filter would always be one short." },
            { text: "Yes, and also remove the word report", reason: "report() is only the range's harmless collector. A real attacker's code would use any words it liked." },
          ],
          hints: [
            "Module 6 showed what happened when a developer stripped <script> and onerror. What ran next?",
            "Think back to that second attempt in Module 6 and which tag it used. Then ask of each option: would the next trick need a new word on the list, or would it no longer matter what was typed?",
          ],
        },
      ],
    },
    {
      title: "Sort the fixes",
      minutes: 8,
      summary: "Sort Nell's changes into the fix, the backups behind it, and the changes that do not hold, then settle Femi's question about the cookie.",
      goal: "Stage 3 · Sort the fixes. Nell has suggested changes. Decide which fix the problem, which back the fix up, and which do not hold, then answer Femi.",
      parts: [
        {
          kind: "buckets",
          id: "fixes",
          title: "Nell's changes",
          prompt: "Nell has suggested eight changes. Sort each one: does it fix the problem, back the fix up, or not hold?",
          labels: { in: "Fixes it", out: "Does not hold", ask: "Backs it up" },
          items: [
            { label: "Print every post and search term as text (encode on output), as the name field already does", bucket: "in", note: "Every tag a listener types is printed, never run. This is the fix." },
            { label: "Add onerror to stripScripts(), next to <script>", bucket: "out", note: "Another blocklist. Other tags fire other events, and odd capitals slip past." },
            { label: "Mark the session cookie HttpOnly", bucket: "ask", note: "If a script ever runs again, it cannot read the session. A backup, not the fix: the script still runs." },
            { label: "Use the framework's normal text rendering for posts, never innerHTML with what listeners typed", bucket: "in", note: "The framework encodes by default. The bug appears only when raw input is dropped in as HTML." },
            { label: "Only let signed-in listeners post", bucket: "out", note: "tester01 was signed in. Anyone can make an account, and a stored post still runs for every reader." },
            { label: "Send a Content-Security-Policy that lets only the station's own scripts run", bucket: "ask", note: "The browser refuses injected scripts even if one slips through. A strong backup behind the fix." },
            { label: "Run DJ bios, which may hold bold text and links, through a trusted sanitiser library", bucket: "ask", note: "Where some HTML must be allowed, a trusted library cleans it; never a home-made filter." },
            { label: "Take the search box out of the menu", bucket: "out", note: "A search link still works for anyone who opens it. Hiding the box changes nothing." },
          ],
          hints: [
            "The fix stops what a listener typed from ever being read as HTML. A backup limits the harm if something slips through. Anything that hides or filters does not hold.",
            "Picture a post with a tag in it after each change. If it is printed as words, the change fixes it. If it still runs but can do less, the change backs it up. If the same post still runs, or a new wording gets past, it does not hold.",
          ],
          solved: "The fix, three backups behind it, and no filters that are always one tag short.",
        },
        {
          kind: "pick",
          id: "cookie",
          title: "Femi's question",
          prompt: "Femi asks: \"If Nell marks the cookie HttpOnly today, is the wall safe until the rest is done?\" What do you tell Femi?",
          options: [
            { text: "Yes: with HttpOnly, an injected script can do nothing", reason: "It cannot read the cookie, but it still runs as the viewer and can act on the page as them." },
            { text: "Yes, as long as nobody signs in as admin", reason: "Staff need to sign in, and every listener who opens the wall runs the post too." },
            {
              text: "No. HttpOnly stops a script reading the session, but a saved post still runs in every visitor's browser and can act as them. Printing posts as text is what fixes it",
              correct: true,
              reason: "A good backup, worth doing today. It is not the fix.",
            },
          ],
          hints: [
            "What does HttpOnly stop a script doing, and what does it leave the script free to do?",
            "Think about run 1 again with HttpOnly switched on. Would report() still be called when someone opens the wall? Compare that with what each answer says.",
          ],
        },
      ],
    },
    {
      title: "Write the finding",
      minutes: 8,
      summary: "Write the finding for Femi: the wall, the search, the fix, the backups, and how the testing was done.",
      goal: "Stage 4 · Write the finding. Build the finding for Femi from five slots, one choice each: the request wall, the search, the fix, the backups, and how the testing was done.",
      parts: [
        {
          kind: "compose",
          id: "finding",
          title: "The finding",
          prompt: "Pick one sentence for each slot. The finding builds as you go. Femi's scope, from the email: staging only, posts only from tester01, harmless test posts that call report() and nothing else, and Femi opens the wall once as admin. Jonah deleted the test post after run 2.",
          to: "Femi Adeyemi, Station Manager, Saltmarsh Radio",
          subject: "Finding: request wall on staging.saltmarshradio.range",
          greeting: "Hi Femi,",
          signoff: "Lead operator, {callsign}",
          slots: [
            {
              label: "The request wall",
              options: [
                {
                  text: "Saved requests go onto the wall as live HTML, so a post's code runs for everyone who opens it. Our harmless test post ran in tester01's browser and then in yours while you were signed in as admin.",
                  correct: true,
                  reason: "What the flaw is, who it reaches, and the run that proves it.",
                },
                { text: "Your admin session was stolen through the wall: when you opened our test post as admin, its code copied your session cookie, and anyone who holds that cookie can sign in as you. Change your password and sign out everywhere today.", reason: "Nothing was stolen: only the word tester01 was collected. Report what happened." },
                { text: "The wall has a small display bug: now and then a saved request shows up with odd formatting, or a box appears that nobody typed. It is untidy more than anything, and it can wait until somebody is next working on the page.", reason: "Code running in every visitor's browser is not a display bug. Say what it is." },
              ],
            },
            {
              label: "The search",
              options: [
                { text: "(Leave it out: the search only made a word bold.)", leaveOut: true, reason: "Bold proves the words come back as live HTML. A link with a script in it would run for whoever opened it." },
                { text: "The show search is safe, because it only shows results and saves nothing. A search for <b>rain</b> showed rain in bold, but that is only how the page looks: nobody else sees what a visitor searched for, so there is nothing here to fix.", reason: "Run 3 showed it puts the visitor's words on the page as live HTML." },
                {
                  text: "The show search also puts the words a visitor searched for onto the page as live HTML: a search link for <b>rain</b> showed rain in bold. A link with a script in it would run for whoever opened it.",
                  correct: true,
                  reason: "The second way in, with the harmless proof and what it would allow.",
                },
              ],
            },
            {
              label: "The fix",
              options: [
                { text: "Add onerror to the filter next to <script>, so that posts like our test one are blocked, and ask the team to add any other tags and words to the list as new ones turn up. The search can share the same list.", reason: "A blocklist is always one tag short: an <svg> fires onload. Encode instead." },
                {
                  text: "Print every post and search term as text, as the listener name already is, using the framework's normal text rendering and never innerHTML with what listeners typed.",
                  correct: true,
                  reason: "The one fix that works, and it already works on the name field.",
                },
                { text: "Only let signed-in listeners post or search, so that there is a name against everything on the wall, and close the account of any listener who saves a post with code in it.", reason: "Anyone can make an account, and a saved post still runs for every reader." },
              ],
            },
            {
              label: "The backups",
              options: [
                { text: "(Leave it out: the fix is enough.)", leaveOut: true, reason: "The fix closes this hole; the backups limit the harm of the next one. Nell should hear both." },
                {
                  text: "Behind the fix: mark the session cookie HttpOnly (today it has no such flag), send a Content-Security-Policy that allows only the station's own scripts, and clean DJ bios with a trusted sanitiser library.",
                  correct: true,
                  reason: "Each backup limits what a script could do if one ever slips through.",
                },
                { text: "Behind the fix: mark the session cookie HttpOnly (today it has no such flag), and then the rest can wait. Once a script cannot read the cookie, a post that slips through can do no harm, so there is nothing more to add.", reason: "HttpOnly hides the cookie but the post still runs as the viewer. It backs up the fix; it does not replace it." },
              ],
            },
            {
              label: "How the testing was done",
              options: [
                { text: "(Leave it out: Femi was there for run 2.)", leaveOut: true, reason: "Femi saw one run. The finding should say how all of it was done and that the test post is gone." },
                { text: "Every test ran on staging, and every post came from tester01. You opened the wall once as admin, as agreed, and our test post sent your admin cookie to our own server, to prove that it could be done. We have kept the cookie in case you would like to see it, and we deleted the post after run 2.", reason: "That never happened, and Femi's scope forbids sending anything off the range." },
                {
                  text: "Every test ran on staging. Every post came from tester01, and you opened the wall once as admin, as agreed. The test post only called the range's report() collector with a word: nothing left the range, no session was collected, and the post was deleted after run 2.",
                  correct: true,
                  reason: "What was done, inside Femi's scope, and the clean-up.",
                },
              ],
            },
          ],
          hints: [
            "Femi needs both ways in with the proof for each, the fix that works, the backups behind it, and how the test ran. Never claim more than the runs showed.",
            "Check each line against Jonah's three runs and the note under them. Look for lines that claim more than was received, that rely on a list of blocked words, or that leave out what happened to the test post.",
          ],
          solved: "That is a finding Nell can fix from, with the fix already working on the name field.",
        },
      ],
    },
  ],
  reflection: [
    {
      q: "tester01's post on line 07 ran in Femi's browser. Why did Femi's browser run code a listener had written?",
      idea: "The browser trusts the page",
      options: [
        { text: "Because Femi was signed in as admin, and admins run every script.", reason: "Any viewer's browser ran it; tester01's did too in run 1. Being admin only made it worse." },
        { text: "Because the station's player.js loaded it.", reason: "player.js is the station's own script and played no part. The post was in the page itself." },
        { text: "Because Femi clicked on the post.", reason: "Nobody clicked. The broken image fired its onerror the moment the page loaded." },
        {
          text: "The post was part of the page's HTML, and the browser cannot tell the station's code from code a listener slipped in. It runs whatever the page holds.",
          correct: true,
          reason: "Right. The browser trusts the page, so the page must never hold live input.",
        },
      ],
    },
    {
      q: "The wall and the search both showed live HTML. Why was the wall the worse of the two?",
      idea: "Stored and reflected",
      options: [
        {
          text: "The wall saves the post and runs it for everyone who opens it, staff included. The search only runs for someone who opens a crafted link.",
          correct: true,
          reason: "Right. Stored reaches every reader; reflected needs each victim to open the link.",
        },
        { text: "Because the search only works for signed-in listeners.", reason: "Run 3 was a link anyone could open. The difference is that the wall keeps the post." },
        { text: "Because bold text is harmless.", reason: "Bold was only the harmless proof. A script in a search link would run too." },
        { text: "Because the wall has more listeners than the search.", reason: "The difference is in how it runs: saved for every reader, or once per link." },
      ],
    },
    {
      q: "stripScripts() removed every <script> tag, yet line 07 ran. Why?",
      idea: "Event handlers",
      options: [
        { text: "Because the filter only runs on the live site.", reason: "The comment says posts are cleaned before saving, on staging too. It just looks for the wrong thing." },
        {
          text: "Line 07 has no <script> tag: an image that fails to load runs its onerror code. Code can run from an event on any tag.",
          correct: true,
          reason: "Right. Which is why a filter for one tag or one word never holds.",
        },
        { text: "Because tester01 wrote <SCRIPT> in capitals.", reason: "There is no script tag in line 07 at all, in any case." },
        { text: "Because the filter was switched off for testing.", reason: "Nothing says so. The filter worked; it was the wrong defence." },
      ],
    },
    {
      q: "The listener name on line 06 was safe and the post on line 07 was not. What did the name field do that the post did not?",
      idea: "Output encoding",
      options: [
        { text: "It removed the tag from the name.", reason: "The tag is still there: you can read <i> on the page. It was printed, not removed." },
        { text: "It checked tester01 was allowed to use tags.", reason: "No permission was checked. The name was simply printed as text." },
        {
          text: "It encoded < and > as &lt; and &gt;, so the browser printed the tag as text instead of acting on it.",
          correct: true,
          reason: "Right. Encode on output, and a tag is just characters.",
        },
        { text: "It was shorter than the post.", reason: "Length makes no difference. How it was put on the page does." },
      ],
    },
    {
      q: "Why did HttpOnly and the Content-Security-Policy go in \"backs it up\", not \"fixes it\"?",
      idea: "HttpOnly and CSP",
      options: [
        { text: "Because they do not work in every browser.", reason: "They are widely supported. The point is what they leave in place." },
        { text: "Because Femi has to pay for them.", reason: "They are settings, not products. What matters is that the post would still be live HTML." },
        {
          text: "They limit what a script can reach or stop scripts the browser does not trust, but the post would still be live HTML in the page. Encoding removes the problem; they catch what slips through.",
          correct: true,
          reason: "Right. Fix first, then the backups behind it.",
        },
        { text: "Because they slow the site down.", reason: "Neither slows anything noticeably. They are backups because the post would still be live HTML." },
      ],
    },
  ],
  debrief: {
    flag: "flag{print_it_never_run_it}",
    summary:
      "You read Saltmarsh's request wall as the server sent it, found where listener input stays live and where it is already encoded, judged whose browser the test post reached without claiming a theft that never happened, sorted encoding from the backups and the filters, and gave Femi a finding Nell can fix from.",
    talk: [
      "The name field was safe and the post field on the same page was not. How do gaps like that creep into one app?",
      "Run 2 collected only a word, but the cookie could have been read. How should a finding talk about what could have happened?",
      "Femi watched the test post run in an admin's browser. Why is it worth agreeing a run like that with a client first?",
    ],
  },
  recap: { title: "What you have found so far", stage: [0, 1, 2] },
};
