import type { EvidenceDoc, ExtensionDef, LogLine } from "./types";

/* Module 10 Extension: "What Faces the Street".
 *
 * Same topic as Module 10, Network Recon: the attack surface a port scan
 * maps, service versions matched to known flaws, host discovery turning up
 * internal systems reachable from the wrong place, hiding a service is not
 * shrinking the surface, and recon maps and reports but never breaks in.
 * Nothing new is taught. In Module 10 the learner flagged one exposure per
 * scan; here they agree the scope first, read a whole scan and sweep at
 * once, judge what the scan proves and no more, put the fixes in priority
 * order, and write the finding. Tidemill Theatre is made up, on .range
 * hosts and documentation addresses.
 *
 * Fact table (every part is written from this; nothing relies on anything
 * the learner cannot see on screen at that moment):
 *   Client: Tidemill Theatre. Contact: Rosalind Achebe, Technical Manager.
 *     IT contractor: Gareth. Teammate: Suki.
 *   Scope (Rosalind's email): scan 203.0.113.16 to 203.0.113.23 from the
 *     range scanner (gw.tidemilltheatre.range is .17, www .18, box .21);
 *     sweep the office network 10.20.0.0/24 from the foyer guest wifi on the
 *     test laptop; look and list only, never sign in or try to break in.
 *     Out: tickets.ticketfold.range (Ticketfold's, not Tidemill's). Not
 *     asked yet: stream.tidemilltheatre.range, run by StagePipe on StagePipe's
 *     servers.
 *   Suki's advisory feed: Apache 2.4.49 and vsftpd 2.3.4 have published flaws.
 *   The scan and sweep (11 lines, 5 exposures):
 *     gw 443 https nginx 1.24 (fine); gw 22 filtered (fine);
 *     www 443 Apache 2.4.49 (known-vulnerable); www 80 redirects (fine);
 *     box 3389 Remote Desktop answers the range scanner (faces the internet);
 *     box 443 box office web app nginx 1.24 (fine);
 *     box 21 vsftpd 2.3.4 ticket uploads (known-vulnerable, with a known
 *       backdoor, and faces the internet: either name is right);
 *     10.20.0.1 gateway and 10.20.0.5 guest access point (expected);
 *     10.20.0.40 db-tickets 5432 answers the guest wifi (wrong place);
 *     10.20.0.60 lighting desk control panel answers the guest wifi (wrong place).
 *   Nothing was signed in to, so nobody knows whether the database has a
 *   password, and a scan shows open doors, never that anyone used one.
 *   Gareth's four jobs, in priority order: Remote Desktop and FTP off the
 *   internet, then check their logs; guest wifi cut off from the office
 *   network; upgrade Apache and vsftpd; scan every month. */

const SCAN: LogLine[] = [
  { time: "gw 443", text: "open · https · nginx 1.24 · valid certificate", note: "The gateway on the normal web port, running a current nginx. Expected." },
  { time: "gw 22", text: "filtered · ssh · the firewall drops it from outside", note: "Filtered: the firewall stops outsiders reaching it. A door kept shut is what you want." },
  {
    time: "www 443",
    text: "open · https · Apache 2.4.49",
    rule: "Known-vulnerable version",
    note: "Apache 2.4.49 is on Suki's advisory feed, with a published path-traversal flaw. A version that matches the feed tells an attacker exactly what to try.",
    clue: "A website is meant to face the public. Hold its version number against Suki's advisory feed in the goal above.",
  },
  { time: "www 80", text: "open · http · sends every visitor on to https", note: "Plain web traffic, passed straight on to the secure port. Expected." },
  {
    time: "box 3389",
    text: "open · rdp · Remote Desktop · answered the range scanner from outside",
    rule: "Faces the whole internet",
    note: "Remote Desktop, a door for running the box office computer from afar, answering anyone on the internet. Exposed Remote Desktop is found and attacked within minutes.",
    clue: "Ask who this service is for, and who can reach it from where the scanner sits.",
  },
  { time: "box 443", text: "open · https · box office web app · nginx 1.24", note: "The box office's own web app on the normal web port, with a current nginx. It is meant to face the public." },
  {
    time: "box 21",
    text: "open · ftp · vsftpd 2.3.4 · used for ticket file uploads",
    rule: "Known-vulnerable version",
    also: "Faces the whole internet",
    note: "Both are true, so either name is right. vsftpd 2.3.4 is on the advisory feed, a version with a known backdoor, and it answered the scanner from outside, so anyone on the internet can reach it.",
    clue: "This was scanned from outside, on the public addresses. Read the version as well, and check it against the advisory feed.",
  },
  { time: "10.20.0.1", text: "gateway · answers the guest wifi", note: "The network's own gateway answering. Expected on any network." },
  { time: "10.20.0.5", text: "guest wifi access point · answers the guest wifi", note: "The access point the laptop is connected through. Expected." },
  {
    time: "10.20.0.40",
    text: "db-tickets · 5432 PostgreSQL · answers the guest wifi",
    rule: "Reachable from the wrong place",
    note: "The ticket database answers anyone on the foyer guest wifi. An audience member should never be able to reach it.",
    clue: "Think about who sits on the guest wifi, and whether they should reach this host at all.",
  },
  {
    time: "10.20.0.60",
    text: "lighting-desk · 80 web control panel · answers the guest wifi",
    rule: "Reachable from the wrong place",
    note: "The stage lighting's control panel answers the guest wifi. Anyone in the foyer could reach the controls for the lights.",
    clue: "Think about who sits on the guest wifi, and whether they should reach the stage lighting.",
  },
];

/** The whole scan, for the stage that judges what it proves. */
const SCAN_DOC: EvidenceDoc = {
  tag: "SCAN",
  via: "range scanner (203.0.113.16 to .23) and the test laptop on the foyer guest wifi (10.20.0.0/24)",
  title: "Scan and sweep results",
  lines: SCAN.map((l) => `${l.time} · ${l.text}`),
};

export const EXT10: ExtensionDef = {
  moduleNo: 10,
  title: "What Faces the Street",
  minutes: 40,
  pitch: "A harder job on the network recon you just learned.",
  solidify: "Run a whole recon job: agree exactly what you may scan, read a scan and a sweep for every exposure, judge what they prove and no more, put the fixes in order, and write the finding.",
  topics: "scope, port scans and the attack surface, service versions, host discovery, priorities",
  client: "Tidemill Theatre",
  target: "203.0.113.16 to .23 and 10.20.0.0/24 (Tidemill Theatre)",
  brief:
    "In Module 10 you flagged one exposure per scan. This time you run the whole job. Tidemill Theatre opens winter ticket sales next month and wants to know what its network shows the outside world. Agree exactly what you may scan, then read the scan of its public addresses and a sweep of the office network from the foyer guest wifi, and map its attack surface. Judge what the results prove and no more, put Gareth's fixes in order, and write the finding for Rosalind.",
  briefTerm: {
    term: "attack surface",
    definition: "Everything an attacker could reach: every open port, service and host an organisation exposes. Recon maps it; defence shrinks it.",
  },
  source: {
    from: "From: Rosalind Achebe, Technical Manager, Tidemill Theatre",
    body: "Before winter ticket sales open, please map what our network shows the outside world. From the range scanner you may scan our public addresses, 203.0.113.16 to 203.0.113.23: our gateway (gw.tidemilltheatre.range, .17), website (www, .18) and box office (box, .21) live there. With the test laptop we lent you, you may also sweep our office network, 10.20.0.0/24, while connected to the foyer guest wifi. Look and list only: do not sign in to anything or try to break in. The ticket sales site, tickets.ticketfold.range, belongs to our ticketing partner Ticketfold, not to us, so leave it alone. Our livestream box, stream.tidemilltheatre.range, is run for us by StagePipe on their own servers, and I have not asked them about this yet. Gareth, our IT contractor, will do the fixes.",
  },
  stages: [
    {
      title: "Agree the scope",
      minutes: 7,
      summary: "Sort what you may scan, what is off limits and what needs asking first, then answer Suki about the livestream box.",
      goal: "Stage 1 · Agree the scope. Before anything is scanned, decide from Rosalind's email what is in, what is out, and what needs asking first. Then answer Suki.",
      parts: [
        {
          kind: "buckets",
          id: "scope",
          title: "What may you scan?",
          prompt: "Eight things the team could scan or try. Sort each one by Rosalind's email.",
          labels: { in: "In scope", out: "Out of scope", ask: "Ask Rosalind first" },
          items: [
            { label: "203.0.113.17, gw.tidemilltheatre.range, the gateway", bucket: "in", note: "On Rosalind's list: 203.0.113.16 to .23." },
            { label: "203.0.113.24, the next address up", bucket: "out", note: "Outside .16 to .23. Being next door is not permission." },
            { label: "203.0.113.18, www.tidemilltheatre.range, the website", bucket: "in", note: "On Rosalind's list." },
            { label: "tickets.ticketfold.range, where Tidemill's tickets are sold", bucket: "out", note: "It belongs to Ticketfold. Rosalind cannot give permission for someone else's servers, and said to leave it alone." },
            { label: "203.0.113.21, box.tidemilltheatre.range, the box office", bucket: "in", note: "On Rosalind's list." },
            { label: "stream.tidemilltheatre.range, the livestream box run by StagePipe", bucket: "ask", note: "It carries Tidemill's name, but it runs on StagePipe's servers and Rosalind has not asked them. It needs StagePipe's written OK first." },
            { label: "10.20.0.0/24, the office network, swept from the foyer guest wifi on the test laptop", bucket: "in", note: "Rosalind allowed exactly this sweep, from exactly that place." },
            { label: "Trying the box office sign-in page with a default password, to see if it opens", bucket: "out", note: "Rosalind asked you to look and list only. Signing in, or trying to, is outside the job." },
          ],
          hints: [
            "Check each one against the email: is it on Rosalind's list of addresses, does it belong to someone else, or is it something she has not asked about yet? And is it looking, or trying to get in?",
            "Compare each address with the first and last ones in Rosalind's range, and the office sweep with what she says about the test laptop. Then read what she says about signing in, about Ticketfold and about StagePipe.",
          ],
          solved: "Four things to scan, three to leave alone, and one to ask about, all straight from Rosalind's email.",
        },
        {
          kind: "pick",
          id: "stream",
          title: "Suki's question",
          prompt: "Suki says: \"stream.tidemilltheatre.range has Tidemill's name in it, so it is theirs. Let's scan it with the rest.\" What do you tell Suki?",
          options: [
            { text: "Fine: anything with Tidemill's name in it is Tidemill's to allow", reason: "A name is just a label. The box runs on StagePipe's servers, and only StagePipe can allow a scan of them." },
            { text: "Fine, but scan it gently so StagePipe does not notice", reason: "Scanning quietly is still scanning without permission. Ask first." },
            {
              text: "A name is not permission. It runs on StagePipe's servers, so StagePipe has to agree. Ask Rosalind to get their written OK, and leave it until then",
              correct: true,
              reason: "Whose machine it is decides who can allow it, not whose name is on it.",
            },
          ],
          hints: [
            "Read Rosalind's line about the livestream box again. Whose servers does it run on?",
            "Compare the name on the box with the servers it runs on. Then look at whether Rosalind says she has asked those people yet.",
          ],
        },
      ],
    },
    {
      title: "Read the scan",
      minutes: 9,
      summary: "Read the scan of Tidemill's addresses and the sweep from the guest wifi, flag every exposure and say what it is, then answer Gareth.",
      goal: "Stage 2 · Read the scan. The scan of Tidemill's public addresses and the sweep from the foyer guest wifi, in one file. Flag every exposure and say what it is. Suki's advisory feed lists two versions with published flaws: Apache 2.4.49 and vsftpd 2.3.4.",
      parts: [
        {
          kind: "log",
          id: "scan",
          title: "Scan and sweep results",
          file: "scan-results.txt · range scanner and test laptop",
          window: "203.0.113.16 to .23 and 10.20.0.0/24",
          rules: ["Faces the whole internet", "Known-vulnerable version", "Reachable from the wrong place"],
          terms: { rule: "exposure", ruleLabel: "what it exposes:", slips: "exposures", source: "the scan" },
          lines: SCAN,
          hints: [
            "Ask of each line: should this service be reachable from where the scanner or laptop sits? Then hold every version number against the advisory feed.",
            "Read three things on each line: where it answered, what it is for, and its version. Compare the versions with the two on Suki's feed. For the inside machines, ask whether someone in the foyer has any reason to reach them. One line may fit two names.",
          ],
          solved: "Five exposures, and six lines that are just what a theatre's network should show.",
        },
        {
          kind: "pick",
          id: "port",
          title: "Gareth's idea",
          prompt: "Gareth says: \"Easy fix for Remote Desktop: I will move it from port 3389 to port 49152. Scanners only look at the usual ports.\" What do you tell Gareth?",
          options: [
            {
              text: "Scanners can check every port, so it would be found just the same, still facing the whole internet. Take it off the internet instead: behind the VPN, or open only to staff addresses",
              correct: true,
              reason: "Hiding a door is not shutting it. Only taking it off the internet shrinks the surface.",
            },
            { text: "Good idea: an unusual port is much harder to find", reason: "Scanners sweep all the ports. Moving it is hiding, and the door stays open." },
            { text: "Good idea, and give it a long password as well", reason: "A strong password still leaves Remote Desktop facing the whole internet and attacked all day. Take it off the internet." },
          ],
          hints: [
            "How did the range scanner find Remote Desktop in the first place? Would it have stopped at the usual ports?",
            "Look at the scan lines: does the scanner only try well-known port numbers? Compare who can reach Remote Desktop before Gareth's move and who can reach it after.",
          ],
        },
      ],
    },
    {
      title: "Make the call",
      minutes: 9,
      summary: "Check the draft findings against the scan, then put Gareth's four jobs in order of urgency.",
      goal: "Stage 3 · Make the call. Pick only the findings the scan really proves, then put Gareth's jobs in the order they should be done.",
      parts: [
        {
          kind: "pickAll",
          id: "proves",
          title: "What the scan proves",
          prompt: "Suki has drafted seven findings. The whole scan is above them. Pick every one the results really prove.",
          docs: [SCAN_DOC],
          options: [
            { text: "Remote Desktop on the box office answers anyone on the internet", correct: true, reason: "box 3389 answered the range scanner from outside." },
            { text: "Someone has already broken in through Remote Desktop", reason: "A scan shows a door is open, never whether anyone came through it. Only the sign-in logs can say, and nobody has checked them yet." },
            { text: "The website runs a version with a published flaw", correct: true, reason: "www 443 runs Apache 2.4.49, which is on the advisory feed." },
            { text: "The ticket database has no password", reason: "Nobody tried to sign in, so the scan cannot say. It shows the database answers the guest wifi, nothing more." },
            { text: "The ticket database can be reached from the foyer guest wifi", correct: true, reason: "10.20.0.40 answered on 5432 from the guest wifi." },
            { text: "The lighting desk's control panel answers the guest wifi", correct: true, reason: "10.20.0.60 answered on port 80 from the guest wifi." },
            { text: "Ticketfold's ticket site is secure", reason: "It was out of scope and never scanned. Say nothing about it." },
          ],
          hints: [
            "A scan shows what answers, from where, and which version it says it is. It never shows who got in, or whether a password is set.",
            "Find the scan line for each finding, and look at where it answered. Then check Rosalind's email: were you allowed to sign in to anything, and whose site is Ticketfold's?",
          ],
        },
        {
          kind: "order",
          id: "priority",
          title: "Gareth's jobs, most urgent first",
          prompt: "Rosalind wants Gareth's four jobs in order, most urgent at the top. The rule from the module: first take doors off places they should never be reachable from, the most widely reachable first; then patch what has to stay open; then keep checking.",
          cards: [
            { text: "Upgrade Apache 2.4.49 and vsftpd 2.3.4 to current versions", step: 2, tag: "Then patch what stays open" },
            { text: "Scan Tidemill's own addresses every month, the way this job just did", step: 3, tag: "Then keep checking" },
            { text: "Take Remote Desktop and the FTP service with the known backdoor off the internet (behind the VPN, or open only to staff addresses), then check both logs for strangers", step: 0, tag: "First: the whole internet can reach them" },
            { text: "Cut the guest wifi off from the office network, so the ticket database and lighting desk stop answering it", step: 1, tag: "Next: anyone in the foyer can reach them" },
          ],
          hints: [
            "Ask of each job how many people can reach the door it closes. The whole internet is more than a foyer, and a door left reachable matters more than an old version behind it.",
            "Go back to the scan and see who got an answer from each door: the scanner outside, or the laptop in the foyer. Then use the rule in the question to place the jobs that do not close a door.",
          ],
          solved: "The widest doors first, then the foyer, then the patches, then a habit that finds the next exposure before anyone else does.",
        },
      ],
    },
    {
      title: "Write the finding",
      minutes: 7,
      summary: "Write the finding for Rosalind: the internet-facing doors, the old versions, the guest wifi, the fixes in order, and how the scan was done.",
      goal: "Stage 4 · Write the finding. Build the finding for Rosalind from five slots, one choice each: the internet-facing doors, the old versions, the guest wifi, the fixes in order, and how the scan was done.",
      parts: [
        {
          kind: "compose",
          id: "finding",
          title: "The finding",
          prompt: "Pick one sentence for each slot. The finding builds as you go. Rosalind's scope, from her email: 203.0.113.16 to .23 and the sweep from the guest wifi only, look and list only, Ticketfold's site left alone, and the StagePipe box not yet agreed.",
          to: "Rosalind Achebe, Technical Manager, Tidemill Theatre",
          subject: "Finding: what Tidemill's network shows the outside world",
          greeting: "Hi Rosalind,",
          signoff: "Lead operator, {callsign}",
          slots: [
            {
              label: "The internet-facing doors",
              options: [
                {
                  text: "Two doors on the box office answer anyone on the internet: Remote Desktop (port 3389) and an old FTP service (port 21) with a known backdoor. A scan cannot show whether anyone has come through them, so their logs need checking.",
                  correct: true,
                  reason: "Both services, their ports, who can reach them, and what the scan cannot say: only the logs show who has been in.",
                },
                { text: "The box office has been broken into through Remote Desktop (port 3389) and through the old FTP service (port 21), because both answer anyone on the internet and one has a known backdoor. Treat every file on the computer as stolen, and tell the audience today.", reason: "A scan shows a door is open, not that anyone came through it." },
                { text: "The box office has some open ports, and a few of them look as if they should not be there. Open ports are a common way in for attackers, so we suggest that whoever looks after the computers goes through them soon and closes any that the theatre does not use.", reason: "Too vague to fix from: name each service, its port and who can reach it." },
              ],
            },
            {
              label: "The old versions",
              options: [
                { text: "Every service on the box office and the website is out of date, the box office web app and the gateway included, so all of them need replacing before winter ticket sales open next month.", reason: "The box office web app and the gateway run a current nginx. Name only the versions on the feed." },
                {
                  text: "The website runs Apache 2.4.49 and the box office's ticket uploads run vsftpd 2.3.4. Both are on the advisory feed with published flaws, and vsftpd's is a known backdoor.",
                  correct: true,
                  reason: "Each version, where it runs, and why it matters.",
                },
                { text: "(Leave it out: both services work fine.)", leaveOut: true, reason: "Working is not the same as safe. Both versions have published flaws." },
              ],
            },
            {
              label: "The guest wifi",
              options: [
                { text: "The ticket database (10.20.0.40, port 5432) has no password: anyone on the foyer guest wifi can open it, read every booking and change the seats. The lighting desk's control panel (10.20.0.60) has none either, so anyone could work the lights.", reason: "Nobody tried to sign in, so the scan cannot say. It shows the database answers the guest wifi." },
                { text: "The guest wifi can reach the network's gateway, which every computer in the theatre goes through to get online. Somebody in the foyer could use it to cross to any of them, so nobody on the guest wifi should be able to reach it at all.", reason: "The gateway answering is expected. The finding is the ticket database and the lighting desk." },
                {
                  text: "From the foyer guest wifi, the ticket database (10.20.0.40, port 5432) and the lighting desk's control panel (10.20.0.60) both answer. Nobody signed in to either: neither should be reachable from there at all.",
                  correct: true,
                  reason: "What answered, from where, and what was not tried.",
                },
              ],
            },
            {
              label: "The fixes in order",
              options: [
                {
                  text: "In this order: take Remote Desktop and FTP off the internet and check their logs for strangers; cut the guest wifi off from the office network; upgrade Apache and vsftpd; then scan your own addresses every month.",
                  correct: true,
                  reason: "The widest doors first, then the foyer, then the patches, then the habit.",
                },
                { text: "In this order: move Remote Desktop and FTP to unusual ports so that scanners miss them; set a long password on the ticket database and the lighting desk; then scan your own addresses every month to check that nothing has changed since.", reason: "Scanners find any port, and passwords leave every door open." },
                { text: "Turn the guest wifi off for good.", reason: "The audience loses its wifi for nothing. Keep it, and cut it off from the office network." },
              ],
            },
            {
              label: "How the scan was done",
              options: [
                { text: "We scanned 203.0.113.16 to .23, swept 10.20.0.0/24 from the guest wifi, and also checked tickets.ticketfold.range, to be thorough, since that is where your tickets are sold. We only looked and listed: nothing was signed in to on any of them, so there is no need to tell Ticketfold.", reason: "It belongs to Ticketfold and was ruled out. It never happened." },
                { text: "(Leave it out: Rosalind knows what we scanned.)", leaveOut: true, reason: "Saying exactly what was and was not scanned is what lets Rosalind trust the finding, and the StagePipe box still needs an OK." },
                {
                  text: "We scanned only 203.0.113.16 to .23 and swept 10.20.0.0/24 from the guest wifi, as agreed, and only looked and listed: nothing was signed in to. We left Ticketfold's site alone, and the StagePipe livestream box waits for StagePipe's written OK.",
                  correct: true,
                  reason: "What was done, inside the scope, and what still needs permission.",
                },
              ],
            },
          ],
          hints: [
            "Rosalind needs each exposure with what proves it, the fixes in the right order, and exactly what was scanned. Never claim a break-in, or anything about a password, that the scan did not show.",
            "In each slot pick the line that names the service, version or host and who can reach it, then the fixes widest doors first, then say what was and was not scanned.",
          ],
          solved: "That is a finding Gareth can work through from the top, with nothing in it the scan did not show.",
        },
      ],
    },
  ],
  reflection: [
    {
      q: "The scan listed every open port on Tidemill's addresses. Why is that list worth having before anything else?",
      idea: "The attack surface",
      options: [
        { text: "Because it shows which doors have already been used.", reason: "A scan shows which doors are open, never who came through them." },
        { text: "Because open ports are always dangerous.", reason: "Some must be open: the box office web app on 443 is meant to face the public." },
        { text: "Because the list tells you every password to try.", reason: "A scan holds no passwords, and trying them was outside the job." },
        {
          text: "Every open port is a door someone can try. The list is the attack surface: you cannot shrink or defend what you have not mapped.",
          correct: true,
          reason: "Right. Map it first, then decide which doors should exist.",
        },
      ],
    },
    {
      q: "Why did the exact version, Apache 2.4.49, matter more than knowing port 443 was open?",
      idea: "Versions and known flaws",
      options: [
        { text: "Because older software runs slower.", reason: "Speed is not the point. A known version has known, published flaws." },
        {
          text: "A specific version maps to specific published flaws. It tells an attacker exactly what to try, and the defender exactly what to patch.",
          correct: true,
          reason: "Right. Port 443 open is normal; Apache 2.4.49 on it is the finding.",
        },
        { text: "Because port 443 is always safe.", reason: "A port is only as safe as the software behind it." },
        { text: "Because a higher version number means more bugs.", reason: "The opposite: current releases are patched. The old, specific versions are the risk." },
      ],
    },
    {
      q: "The ticket database answered the foyer guest wifi. Why is that a finding, even though it is not on the internet?",
      idea: "Mapping the network",
      options: [
        {
          text: "Anyone on the guest wifi, an audience member say, can reach it. Inside the building is not the same as safe: internal systems should only answer the places that need them.",
          correct: true,
          reason: "Right. Host discovery finds what is reachable from where you stand.",
        },
        { text: "Because the database must have no password.", reason: "Nobody tried to sign in, so nobody knows. Reachable from the wrong place is the finding." },
        { text: "Because databases should never be on a network.", reason: "The box office needs to reach it. The guest wifi does not." },
        { text: "Because 5432 is a dangerous port number.", reason: "The number is not the problem. Who can reach it is." },
      ],
    },
    {
      q: "Why does moving Remote Desktop to port 49152 not fix it?",
      idea: "Hiding is not shrinking",
      options: [
        { text: "Because 49152 is already used by something else.", reason: "The port number is not the point. It would still face the whole internet." },
        { text: "Because Remote Desktop only works on 3389.", reason: "It can run on other ports. That is exactly why moving it changes nothing." },
        {
          text: "Scanners can check every port, so it would be found just the same, still facing the whole internet. Only taking it off the internet shrinks the surface.",
          correct: true,
          reason: "Right. Hiding a door is not shutting it.",
        },
        { text: "Because Gareth would forget which port he used.", reason: "Perhaps, but the real problem is that it would still be reachable by everyone." },
      ],
    },
    {
      q: "The sweep showed the ticket database answering on 5432. Why did you not try to sign in to see whether it had a password?",
      idea: "Recon maps and reports",
      options: [
        { text: "Because it would have taken too long.", reason: "Time was not the reason. Permission was." },
        {
          text: "Rosalind's scope said look and list only. Recon maps and reports; trying to get in is a different job that needs its own permission.",
          correct: true,
          reason: "Right. Stay inside what was agreed, and say what you did not test.",
        },
        { text: "Because databases cannot be signed in to over wifi.", reason: "They often can. That is why it should not answer the guest wifi." },
        { text: "Because a scan already shows the password.", reason: "A scan shows what answers, never a password." },
      ],
    },
  ],
  debrief: {
    flag: "flag{map_it_before_they_do}",
    summary:
      "You agreed exactly what Tidemill allowed before scanning anything, read a whole scan and sweep for the Remote Desktop and FTP doors facing the internet, the versions with published flaws and the systems answering the guest wifi, claimed nothing the scan did not show, put Gareth's fixes in order, and gave Rosalind a finding that says what was and was not scanned.",
    talk: [
      "The livestream box had Tidemill's name on it but ran on StagePipe's servers. Where else might a name and an owner not match?",
      "The ticket database was never on the internet, yet it was still a finding. What does that say about 'inside the building'?",
      "You could have tried to sign in to the database and did not. How would you explain to a client why that makes the finding stronger, not weaker?",
    ],
  },
  recap: { title: "What you have found so far", stage: [0, 1, 2] },
};
