import type { EvidenceDoc, ExtensionDef } from "./types";

/* Module 2 Extension: "The Open Book".
 *
 * Same topic as Module 2, Reconnaissance & OSINT: passive against active,
 * OSINT on people, on infrastructure, and in documents and leaks, and what
 * a defender can and cannot undo. Nothing new is taught. In Module 2 the
 * learner read one source at a time for Caldera; here they lead the whole
 * passive job, check the dates on their sources, join small leaks into one,
 * and write the exposure report. Kestrel Ferries is made up, on .range hosts.
 *
 * Fact table (every part is written from this; nothing relies on anything
 * the learner cannot see on screen at that moment):
 *   Client: Kestrel Ferries. Contact: Nadia Osei, Operations Director.
 *   Scope (Nadia's email): passive reconnaissance of kestrelferries.range;
 *     do not log in to anything, scan or probe, or contact staff; ring her
 *     straight away about anything urgent; written report due Friday.
 *   Crew page: Captain Rhys Avery, Head of Fleet; Sara Mensah,
 *     Communications, s.mensah@kestrelferries.range; bookings@ (shared).
 *   Job advert, 5 months old: report to the IT manager, Tom Hale; help
 *     launch the new crew rota site (no address given).
 *   Company post, 2 weeks old: Joel Pryce is the new IT manager; Tom Hale
 *     moved to Fleet Systems. So: j.pryce@kestrelferries.range (likely).
 *   Certificate log: www, book, mail, rota, rota-test, intranet-2019, status.
 *   Home page links: book (Book a crossing), status (Sailing updates),
 *     /crew. Unlinked: mail, rota, rota-test, intranet-2019.
 *   Timetable PDF properties: Author r.avery; folder kf-files01/fleet/drafts.
 *   Paste paste.range/k7r2: ROTA_HOST=rota-test..., ROTA_USER=r.avery,
 *     ROTA_PASS (a password). r.avery = Captain Rhys Avery.
 *   Teammate: Ash (thinks trying names on the login is passive). */

const CREW_PAGE: EvidenceDoc = {
  tag: "WEBSITE",
  via: "kestrelferries.range/crew",
  title: "Meet the crew",
  lines: [
    "Captain Rhys Avery, Head of Fleet",
    "Sara Mensah, Communications: s.mensah@kestrelferries.range",
    "Bookings and lost property: bookings@kestrelferries.range",
  ],
};

export const EXT02: ExtensionDef = {
  moduleNo: 2,
  title: "The Open Book",
  minutes: 40,
  pitch: "A harder job on the recon you just learned.",
  solidify: "Lead a whole passive recon job: plan it so nothing touches the target, piece people and systems together from public sources, join small leaks into one, and write the exposure report.",
  topics: "passive and active recon, people, infrastructure, documents and leaks",
  client: "Kestrel Ferries",
  target: "kestrelferries.range (public footprint only)",
  brief:
    "In Module 2 you footprinted Caldera Freight one source at a time. This time you lead the whole job. Kestrel Ferries is about to launch a crew rota site for its captains and deckhands, and wants to know what a stranger could already learn about it. Your signed scope is passive reconnaissance only. Plan the recon so it stays that way, work out who runs Kestrel's systems, read the certificate log, a published document and a paste, and write the exposure report for Nadia.",
  briefTerm: {
    term: "passive reconnaissance",
    definition: "Recon that only reads what is already public and never makes the target's systems do anything. The target cannot tell you looked. It is the only kind this job allows.",
  },
  source: {
    from: "From: Nadia Osei, Operations Director, Kestrel Ferries",
    body: "Next month we launch a new crew rota site for our captains and deckhands. Before it goes live, we want to know what a stranger could learn about Kestrel from public sources alone. Your signed scope is passive reconnaissance of kestrelferries.range: read anything that is already public, but do not log in to anything, do not scan or probe our systems, and do not contact our staff. If you find something urgent, ring me straight away. The written report is due on Friday.",
  },
  stages: [
    {
      title: "Plan the recon",
      minutes: 8,
      summary: "Sort the team's list into passive, ruled out and a question for Nadia, then settle a teammate's question about the login page.",
      goal: "Stage 1 · Plan the recon. Nadia's scope is passive reconnaissance only. Before anyone starts, sort your team's list of actions, then answer a teammate's question about the staff login page.",
      parts: [
        {
          kind: "buckets",
          id: "sort",
          title: "Sort the team's list",
          prompt: "Eight actions are on your team's list for Kestrel. Put each one where it belongs.",
          labels: { in: "Passive: in this job", out: "Not in this job", ask: "Ask Nadia first" },
          items: [
            { label: "Read the \"Meet the crew\" page on kestrelferries.range", bucket: "in", note: "Reading a page Kestrel published for anyone is passive, and the page is on the domain in the scope." },
            { label: "Search the public certificate transparency logs for kestrelferries.range", bucket: "in", note: "The logs are public records kept by others. Searching them asks nothing of Kestrel's systems." },
            { label: "Open the timetable PDF on the website and read its properties", bucket: "in", note: "Kestrel published the file for passengers. Reading its hidden properties is still only reading." },
            { label: "Search public paste sites for \"kestrelferries\"", bucket: "in", note: "Paste sites are public, and they are not Kestrel's. Searching them is passive." },
            { label: "Try the email addresses you find on the staff login page, to see which ones exist", bucket: "out", note: "That makes Kestrel's login check each address for you: active recon. Nadia's scope says do not log in to anything, and this job is passive only." },
            { label: "Run a port scan of kestrelferries.range to see what answers", bucket: "out", note: "A scan sends requests to Kestrel's servers. That is active, and the scope says no scanning or probing." },
            { label: "Ring the booking office, posing as a passenger, to ask who runs IT", bucket: "out", note: "Nadia's scope says do not contact our staff. That settles it." },
            { label: "Footprint kestrelholidays.range, the group's holiday company", bucket: "ask", note: "It shares the Kestrel name, but it is a different company on a different domain, and the scope names kestrelferries.range only. Ask Nadia, in writing, whether it can be added." },
          ],
          hints: [
            "For each action, ask: does it make Kestrel's systems or staff do anything? And is it on the domain the scope names? Reading what is public is passive and in. Touching their login, their servers or their people is out. Something on another domain that Nadia might be able to add is a question for her.",
            "Look at the verb in each action. Reading and searching leave Kestrel's own systems and staff alone; trying, scanning and ringing do not. Then check every address against the one domain Nadia's scope names.",
          ],
          solved: "That is the plan: four passive actions, three ruled out, one question for Nadia.",
        },
        {
          kind: "pick",
          id: "ash",
          title: "Is it still passive?",
          prompt: "Your teammate Ash says: \"The staff login page is public, so typing a few names into it to see which ones exist is still passive.\" What do you tell Ash?",
          options: [
            { text: "Fine, as long as Ash tries no more than five names", reason: "The number does not change it. Every try makes Kestrel's login check a name for you, so even one is active." },
            {
              text: "No: every try makes Kestrel's own login check a name, and it lands in their logs. That is active, and this job is passive only.",
              correct: true,
              reason: "Reading what is published is passive. Making the target's system check something for you is active, and Nadia's scope rules it out.",
            },
            { text: "Fine, because anyone can open the login page", reason: "Anyone can read the page, so reading it is passive. Typing into it is something else: it asks Kestrel's system to answer you." },
          ],
          hints: [
            "Passive recon only reads what is already out there. Does typing a name into the login make Kestrel's system do anything?",
            "Think about what the login has to do before it can answer, and what Kestrel would find in its own records afterwards. Then compare that with the word passive in the scope.",
          ],
        },
      ],
    },
    {
      title: "Footprint the people",
      minutes: 8,
      summary: "Work out who runs Kestrel's IT from three public sources, check the dates, and decide how sure the report can be.",
      goal: "Stage 2 · Footprint the people. Read each public source and check how old it is. Work out the IT manager's most likely email, then decide how it goes in the report.",
      parts: [
        {
          kind: "answer",
          id: "email",
          title: "The IT manager's email",
          prompt: "Kestrel's IT manager will run the new rota site. Read all three public sources, then work out the IT manager's most likely email address.",
          docs: [
            CREW_PAGE,
            {
              tag: "JOB ADVERT",
              via: "jobsboard.range · posted 5 months ago",
              title: "IT Support Technician, Kestrel Ferries",
              lines: ["Join a small team that keeps our ferries online.", "You will report to our IT manager, Tom Hale.", "You will help launch our new crew rota site."],
            },
            {
              tag: "COMPANY POST",
              via: "Kestrel Ferries company page · public · 2 weeks ago",
              title: "Welcome aboard, Joel!",
              lines: ["Please welcome Joel Pryce, our new IT manager!", "Tom Hale has moved across to run Fleet Systems.", "Joel's first big job: the crew rota launch."],
            },
          ],
          label: "The IT manager's most likely email",
          placeholder: "name@kestrelferries.range",
          accept: ["j.pryce@kestrelferries.range"],
          near: [
            { answer: "j.pryce", note: "Right name, right pattern. Now add the rest of the address: what comes after the name in Sara Mensah's?" },
            { answer: "j.pryce@", note: "Right so far. Now add the rest of the address: what comes after the @ in Sara Mensah's?" },
            { answer: "j.pryce@kestrelferries", note: "Nearly the whole address. Look at how Sara Mensah's ends, and add the last piece." },
            { answer: "joel.pryce@kestrelferries.range", note: "Right person, wrong pattern. Look at how Sara Mensah's address is written on the crew page." },
            { answer: "jpryce@kestrelferries.range", note: "Nearly. Look at Sara Mensah's address again: there is a full stop between the initial and the surname." },
            { answer: "pryce@kestrelferries.range", note: "Right surname. Sara Mensah's address shows what comes before it." },
            { answer: "t.hale@kestrelferries.range", note: "Tom Hale was the IT manager when the job advert went up, 5 months ago. The newer company post says who it is now." },
            { answer: "tom.hale@kestrelferries.range", note: "Two things to check: who is the IT manager now (see the newest post), and the pattern Sara Mensah's address shows." },
            { answer: "bookings@kestrelferries.range", note: "That is a shared address for bookings, not a person. Kestrel's people have addresses like Sara Mensah's." },
          ],
          miss: "Not that one. Find who is the IT manager now (check the dates), then write their name in the pattern Sara Mensah's address shows.",
          hints: [
            "An address needs a name and a pattern: who the IT manager is now (look at how old each source is), and the pattern Kestrel uses for a person's email (one real address on the crew page shows it).",
            "Put the sources that name an IT manager side by side: which is newer, and what does it say happened to the other person? Then copy the shape of Sara Mensah's address with the right name in it.",
          ],
          solved: "j.pryce@kestrelferries.range, built from the crew page and the company post, without touching anything of Kestrel's.",
          recap: ["IT manager now: Joel Pryce (Tom Hale moved to Fleet Systems)", "Most likely email: j.pryce@kestrelferries.range"],
        },
        {
          kind: "pick",
          id: "sure",
          title: "How sure can the report be?",
          prompt: "You are fairly sure of j.pryce@kestrelferries.range. The scope rules out logging in, scanning and contacting staff. How does the address go in the report?",
          options: [
            { text: "As confirmed: send Joel a friendly email first to check it works", reason: "Emailing Joel is contacting their staff, which the scope rules out. And the risk does not need it confirmed." },
            { text: "Leave it out, because it was not confirmed", reason: "The risk is that a stranger can work it out, confirmed or not. That is exactly what Nadia asked to know." },
            {
              text: "As a likely address worked out from public sources, naming the two sources that give it away",
              correct: true,
              reason: "The finding is that the pattern and the name are both public. Naming the sources shows Kestrel what to change.",
            },
          ],
          hints: [
            "Nadia asked what a stranger could learn. Does a stranger need the address confirmed before it is useful to them? And what would confirming it break?",
            "Check each option against the scope: does it mean contacting anyone? Then ask whether it tells Nadia something true, says how sure you are, and shows where it came from.",
          ],
        },
      ],
    },
    {
      title: "Map the systems and leaks",
      minutes: 9,
      summary: "Compare the certificate log with the website's links, join a document's author to a pasted settings file, and deal with the password in it.",
      goal: "Stage 3 · Map the systems and leaks. Compare the certificate log with the website's links. Then join a document's author to a pasted settings file, and decide what to do about the password in it.",
      parts: [
        {
          kind: "pickAll",
          id: "unlinked",
          title: "What the website never links to",
          prompt: "Six names in the certificate log are not the main website (www). Which ones does nothing on the website link to?",
          docs: [
            {
              tag: "CERT LOG",
              via: "crt.sh · kestrelferries.range",
              title: "Certificates issued for kestrelferries.range",
              lines: [
                "www.kestrelferries.range",
                "book.kestrelferries.range",
                "mail.kestrelferries.range",
                "rota.kestrelferries.range",
                "rota-test.kestrelferries.range",
                "intranet-2019.kestrelferries.range",
                "status.kestrelferries.range",
              ],
            },
            {
              tag: "WEBSITE",
              via: "kestrelferries.range · every link on the home page",
              title: "Links on the home page",
              lines: ["Book a crossing: book.kestrelferries.range", "Sailing updates: status.kestrelferries.range", "Meet the crew: kestrelferries.range/crew", "No other addresses are linked."],
            },
          ],
          options: [
            { text: "book.kestrelferries.range", reason: "The home page links to it, as Book a crossing." },
            { text: "mail.kestrelferries.range", correct: true, reason: "Not linked anywhere, but listed in the log for anyone to read." },
            { text: "rota.kestrelferries.range", correct: true, reason: "The rota site is not launched or linked yet, and the log already lists it." },
            { text: "status.kestrelferries.range", reason: "The home page links to it, as Sailing updates." },
            { text: "rota-test.kestrelferries.range", correct: true, reason: "The rota site's test copy: never linked, and still there to be found." },
            { text: "intranet-2019.kestrelferries.range", correct: true, reason: "An old intranet nobody links to. Forgotten systems are often the weakest ones." },
          ],
          hints: [
            "Hold the two sources side by side: any name in the certificate log that is not in the list of home page links is unlinked.",
            "Go down the certificate log one name at a time and look for it in the list of home page links. Tick a name only when that list does not have it. Leave out www, the main site itself.",
          ],
        },
        {
          kind: "answer",
          id: "owner",
          title: "Whose username is it?",
          prompt: "The timetable PDF and a paste found by searching \"kestrelferries\" both name the same username. Read all three sources, then say whose account it most likely is.",
          docs: [
            {
              tag: "FILE PROPERTIES",
              via: "Kestrel_Summer_Timetable.pdf · properties",
              title: "Summer timetable (PDF)",
              lines: ["Title:    Summer Timetable", "Author:   r.avery", "Made with: Microsoft Word", "Folder:   kf-files01/fleet/drafts"],
            },
            {
              tag: "PASTE",
              via: "paste.range/k7r2 · public",
              title: "rota-test settings",
              lines: ["# rota test settings, do not share", "ROTA_HOST=rota-test.kestrelferries.range", "ROTA_USER=r.avery", "ROTA_PASS=Tidewater#26"],
            },
            CREW_PAGE,
          ],
          label: "The person r.avery most likely belongs to",
          placeholder: "their full name",
          accept: ["Rhys Avery", "Captain Rhys Avery", "Capt Rhys Avery"],
          near: [
            { answer: "r.avery", note: "That is the username itself. The question asks whose it is: find a name on the crew page that fits it." },
            { answer: "Avery", note: "Right surname. Give the person's full name, as the crew page writes it." },
            { answer: "Joel Pryce", note: "Joel is the IT manager, but r.avery does not fit his name. Look for an R. Avery on the crew page." },
            { answer: "Sara Mensah", note: "Sara's address is s.mensah, so r.avery is not hers. Look for an R. Avery on the crew page." },
          ],
          miss: "Look for a name on the crew page that fits r.avery: a first name starting with R, and the surname Avery.",
          hints: [
            "Kestrel's usernames follow the same pattern as its email addresses: first initial, full stop, surname. Which person on the crew page fits r.avery?",
            "Turn each name on the crew page into a username using that pattern, and compare it with the PDF's author line and the paste's user line.",
          ],
          solved: "Rhys Avery. A document's author and a pasted settings file, joined: now a stranger knows whose account that password opens.",
          recap: ["r.avery is Captain Rhys Avery, Head of Fleet: the timetable PDF's author, and the user in the rota-test paste"],
        },
        {
          kind: "pick",
          id: "urgent",
          title: "The pasted password",
          prompt: "The paste shows ROTA_USER=r.avery and a password for rota-test. Nadia's email said: \"If you find something urgent, ring me straight away.\" What do you do now?",
          options: [
            {
              text: "Ring Nadia today so the password is changed now, and put it in the report as well",
              correct: true,
              reason: "Treat a pasted password as already in the wrong hands. Nadia asked for a call about anything urgent, and this is urgent.",
            },
            { text: "Try it on rota-test first, to see if it still works", reason: "That is logging in with someone else's password: active, outside the scope, and using what you found. Report it; never use it." },
            { text: "Keep it for Friday's report, so everything arrives together", reason: "Too slow. Anyone who found the paste can use it until it is changed. An urgent finding goes to the client straight away." },
          ],
          hints: [
            "Two questions: is it safe to wait until Friday, and does the scope let you try the password yourself?",
            "Read what the scope says about logging in, then Nadia's last request about anything urgent. Which option fits both, and how long would the password stay usable under each one?",
          ],
        },
      ],
    },
    {
      title: "Write the exposure report",
      minutes: 7,
      summary: "Build the exposure report to Nadia: the whole picture, the urgent part, the fixes and the limits.",
      goal: "Stage 4 · Write the exposure report. Build the report to Nadia from six slots, one choice each: the whole picture, the pasted password, the certificate log, two fixes, how the job was done, and what no fix can undo.",
      parts: [
        {
          kind: "compose",
          id: "report",
          title: "The exposure report",
          prompt: "Pick one sentence for each slot. The report builds as you go.",
          to: "Nadia Osei, Operations Director, Kestrel Ferries",
          subject: "Exposure report: kestrelferries.range",
          greeting: "Hi Nadia,",
          signoff: "Lead operator, {callsign}",
          slots: [
            {
              label: "What a stranger can piece together",
              options: [
                {
                  text: "From public sources alone, a stranger can work out your IT manager's likely email (j.pryce@kestrelferries.range), find the rota site and its test copy, and match the username r.avery to Captain Rhys Avery.",
                  correct: true,
                  reason: "The whole picture, with the facts that make it up. No single piece is secret; together they are a way in.",
                },
                { text: "A stranger can log in to your rota site today. The address of its test copy, the username r.avery and a working password are all public, so anyone who finds the paste can walk in and change what the crew sees.", reason: "Nobody tried to log in, and the scope did not allow it, so you cannot say the password works. Say what can be pieced together, not more." },
                { text: "Nothing serious: everything we found was already public, so a stranger learns nothing from it that Kestrel had not chosen to publish.", reason: "Being public is the problem. Put together, those pieces give a stranger a name, a username and a site to try them on." },
              ],
            },
            {
              label: "The pasted password",
              options: [
                { text: "(Leave it out: you already know from my call.)", leaveOut: true, reason: "The report is the record Kestrel keeps. Without it, nobody can later see what leaked, or check that it was changed." },
                { text: "A password for rota-test, with the username r.avery, was in a public paste at paste.range/k7r2. We have not tried it. From now on, your team should keep passwords out of shared notes, and look after settings files more carefully.", reason: "It leaves out the one thing that matters most: the password must be changed now, and treated as already stolen." },
                {
                  text: "A password for rota-test, with the username r.avery, was in a public paste at paste.range/k7r2. I rang you about it today: please confirm it has been changed, and treat it as already stolen.",
                  correct: true,
                  reason: "Urgent, on the record, and with the action Kestrel must take.",
                },
              ],
            },
            {
              label: "The certificate log",
              options: [
                { text: "Your unlinked sites (rota, rota-test, mail and intranet-2019) are safe, because nothing on the website points to them. Keep it that way: never add a link to any of them, and a stranger will have no way to learn that they exist, even the old intranet.", reason: "The certificate log already lists them for anyone. Unlinked is not hidden." },
                {
                  text: "The public certificate log lists rota, rota-test, mail and intranet-2019, though nothing on your website links to them. Unlinked is not hidden: keep test copies off the open internet, and close intranet-2019 if nobody uses it.",
                  correct: true,
                  reason: "Exact about what is listed, and clear about what to do.",
                },
                { text: "The public certificate log lists rota, rota-test, mail and intranet-2019. Ask the log to delete those entries, so that nobody can look the names up again. Once they are gone, the test copy can stay where it is, because nobody will know its address.", reason: "Certificate logs are public records that are only ever added to, and copies exist elsewhere. Plan on them staying public." },
              ],
            },
            {
              label: "Two fixes",
              options: [
                {
                  text: "Use role addresses such as it@kestrelferries.range on public pages, and clear the author and folder from documents before you publish them.",
                  correct: true,
                  reason: "That removes the email pattern and the username a stranger used.",
                },
                { text: "Ask your staff to make their personal social media private, and to take Kestrel's name and their job titles off any profile a stranger could read.", reason: "That would not touch what was used here: Kestrel's own crew page, its company post and the PDF's properties." },
                { text: "Stop publishing the timetable, and take the old copies of it off the website.", reason: "Passengers need the timetable. Clear its properties instead: the risk was the hidden author, not the sailing times." },
              ],
            },
            {
              label: "How the job was done",
              options: [
                { text: "We tested your login page to check the email addresses were real, but we did not sign in to anything, scan your systems or contact your staff.", reason: "That did not happen, and it would have broken the scope. A report says only what was done." },
                { text: "(Leave it out: Nadia knows what the scope was.)", leaveOut: true, reason: "Saying what was done, and what was not, is what lets Kestrel trust the report. It belongs in every one." },
                {
                  text: "Everything here came from public sources. We did not log in to anything, scan your systems or contact your staff.",
                  correct: true,
                  reason: "The truth about how the job was done, inside the signed scope.",
                },
              ],
            },
            {
              label: "What no fix can undo",
              options: [
                { text: "Once these changes are made, the leaks are gone for good, because nothing on your website or the paste site will show them any more. There is no need to change anything else.", reason: "Copies, caches and archives keep what was public. The changes stop new leaks; they cannot recall old ones." },
                {
                  text: "These changes stop new leaks, but copies of what was public stay out there. That is why the password has to be changed, not just removed from the paste site.",
                  correct: true,
                  reason: "You cannot un-publish the internet, so you change what leaked.",
                },
                { text: "Delete the old company post, the job advert and the paste, and ask the search engines to forget them. After that, nobody can find Joel's name, his job or the password again.", reason: "Search caches and archives keep their own copies. Deleting helps from now on; it cannot recall what was copied." },
              ],
            },
          ],
          hints: [
            "Nadia needs the whole picture, the urgent password and what to do about it, the names the log gives away, two fixes, an honest line on how the job was done, and the limit of what any fix can do.",
            "In each slot pick the line that is exact and says what to do. Never leave out the password or how the job was done, and never claim more than the job did.",
          ],
          solved: "That is a report Nadia can act on today, and trust.",
        },
      ],
    },
  ],
  reflection: [
    {
      q: "Ash said typing names into the public login page was still passive. Why was it not?",
      idea: "Passive and active",
      options: [
        { text: "It was only wrong because Nadia had not signed the scope yet.", reason: "Nadia had signed. Even with a signature, this job was passive only, and typing into the login is active." },
        {
          text: "Each try makes Kestrel's own login check a name and record it. Passive recon only reads what is already published.",
          correct: true,
          reason: "Right. Reading what is published is passive; making the target's system do something for you is active.",
        },
        { text: "The login page is not really public, because only staff use it.", reason: "Anyone can open the page, so it is public. The problem is typing into it, which makes Kestrel's system answer you." },
        { text: "It would have been passive if Ash had used a private browser window.", reason: "The browser makes no difference. The tries still reach Kestrel's login, so it is active." },
      ],
    },
    {
      q: "Why did you need both the crew page and the company post to work out j.pryce@kestrelferries.range?",
      idea: "OSINT on people",
      options: [
        { text: "The crew page was enough on its own; the post only confirmed it.", reason: "The crew page never names the IT manager. It gives the pattern; the post gives the name." },
        { text: "The post was enough on its own, because it gives Joel's full name.", reason: "A name is not an address. Without Sara Mensah's address you would not know Kestrel writes initial, full stop, surname." },
        { text: "The job advert was the key source, and the other two filled the gaps.", reason: "The advert was 5 months old and named Tom Hale, who has moved on. Following it gives the wrong person." },
        {
          text: "One gave the email pattern and the other the newest name. Neither is a secret, but together they make a likely login.",
          correct: true,
          reason: "Right. In OSINT the leak is the pattern, not any one piece.",
        },
      ],
    },
    {
      q: "Nothing on Kestrel's website links to rota-test. Why could you still find it?",
      idea: "OSINT on infrastructure",
      options: [
        {
          text: "Every HTTPS certificate is recorded in public logs, so the name was listed there for anyone to read.",
          correct: true,
          reason: "Right. Unlinked is not hidden: certificate transparency lists every name a certificate was issued for.",
        },
        { text: "You guessed it from the name of the live rota site.", reason: "No guessing was needed. It was written in the public certificate log." },
        { text: "The job advert gave its address.", reason: "The advert only mentions a new crew rota site, with no address. The certificate log named it." },
        { text: "Search engines list every page on the internet, linked or not.", reason: "Search engines mostly find pages by following links. The certificate log is what lists names nothing links to." },
      ],
    },
    {
      q: "The timetable PDF named r.avery as its author. Why did that matter once you found the paste?",
      idea: "Documents and leaks",
      options: [
        { text: "It did not: the PDF and the paste were separate findings.", reason: "They join up: the same username is in the paste, next to a password." },
        { text: "It showed that Rhys Avery wrote the paste himself.", reason: "It shows whose username it is. Who pasted the settings is not known, and the report does not guess." },
        {
          text: "The paste had the same username next to a password, so the PDF told a stranger whose account that password opens.",
          correct: true,
          reason: "Right. A username from a document plus a leaked secret is a complete way in: small leaks join into a big one.",
        },
        { text: "It proved the paste was genuine, so it was safe to try the password.", reason: "Nothing makes trying it safe or allowed. You report a password you find; you never use it." },
      ],
    },
    {
      q: "Why did the report ask for the pasted password to be changed, not just removed from the paste site?",
      idea: "What a defender cannot undo",
      options: [
        { text: "Asking a paste site to remove something is outside the scope.", reason: "The scope is about what you may do on the job. The reason is that copies of what was public stay public." },
        {
          text: "Anyone may already have copied it. Removing the paste cannot recall those copies, but a new password makes them useless.",
          correct: true,
          reason: "Right. You cannot un-publish the internet, so treat a leaked secret as out there, and change it.",
        },
        { text: "Paste sites never remove anything once it is posted.", reason: "Many will remove a paste when asked. That still does not recall copies already taken." },
        { text: "Changing it is quicker than writing to the paste site.", reason: "Speed is not the reason. Even a removed paste may already be copied, so only a new password closes the gap." },
      ],
    },
  ],
  debrief: {
    flag: "flag{open_book_footprint}",
    summary: "You kept the whole job passive, worked out who runs Kestrel's IT from sources of different ages, found the rota site's test copy in the certificate log, joined a document's author to a pasted password and rang the client before writing it up. Then you told Nadia exactly what a stranger can see, and what no fix can undo.",
    talk: [
      "Ash thought typing names into a public login page was passive. Where exactly is the line between passive and active?",
      "None of Kestrel's leaks was a secret on its own. Which one would you fix first, and why?",
      "The scope ruled out checking j.pryce@kestrelferries.range. Is a report weaker for saying \"likely\"?",
    ],
  },
  // Stage 3 builds on who stage 2 found, and the report in stage 4 on both.
  recap: { title: "What you have found", stage: [1, 2] },
};
