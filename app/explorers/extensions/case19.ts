/* Case 019 Extension: Break the Chain (Cyber Explorers, ages 10-13).
 *
 * Optional, about 15 minutes, offered once Case 019 (Attack Chain) is
 * closed. A new campaign is running, and Tom's football team is its target.
 * Entirely new evidence, a step harder than the case, and ONLY the skills of
 * this case and the ones before it:
 *   - an attack is a chain (recon, lure, access, harvest, spread), and each
 *     stage needs the one before it, so breaking one link stops it all;
 *   - recon makes the bait personal; the lure wears many faces (fake
 *     urgency, a prize with a fee) but the address still tells real from
 *     fake (the two-chunk rule from Case 001);
 *   - defence in depth: two-step blocks a stolen password, a different
 *     password for every site keeps one leak small, backups save locked or
 *     lost files, updates close known holes. No single slip is fatal;
 *   - incident command: messages you never sent mean spread, and speed
 *     matters. Contain it (log out everywhere), tell a trusted adult,
 *     recover (a new password from a clean device, two-step on), report it.
 * Everything is pretend. PixelPlay, GameHub, SnugVault, StreamBox and
 * myschool.com are the course's own; Tom, Kai, Mia, Coach Reid, Hillside
 * and every other address here are made up.
 *
 * FACT TABLE (every stage, hint and debrief line is written from this):
 *   Stage 1, Tom's inbox, six messages. Fake and calm: Coach Reid,
 *   coach.reid@myschool-matchday.net, Saturday's match against Hillside has
 *   moved to 10am, sign in at the link to see team photos
 *   (myschool-matchday.net/photos). Real and urgent: the School Office,
 *   office@myschool.com, kit named and in school by Friday. Fake and
 *   urgent: GameHub Security, security@gamehub.com.lock-notice.net, account
 *   locked, click within 10 minutes. Real and urgent: PixelPlay,
 *   alerts@pixelplay.com, a new sign-in from a laptop, open the app
 *   yourself. Fake and urgent: StreamBox Rewards,
 *   rewards@streambox-teamprize.net, the whole team has won, pay a small fee
 *   at the link. Real and calm: SnugVault, hello@snugvault.com, 32
 *   passwords saved, nothing to do.
 *   Stage 2, four slips. Kai typed his password into a fake page and
 *   someone tries it from another country (two-step). Mia uses one password
 *   for a quiz site and her email, and the quiz site's logins leak (a
 *   different password for every site). A nasty file locks every document
 *   on the team's shared laptop, match videos too (a backup). An old app on
 *   Tom's tablet has a known hole, the fix came out last month and he never
 *   installed it (updates).
 *   Stage 3, the team chat gets free match tickets at
 *   free-team-tickets.net/grab from Tom's account, which he never sent, and
 *   three people have asked him. Spread. He logs out everywhere, tells his
 *   mum, changes the password from a clean device with two-step on, and
 *   reports it with the platform's report button.
 *
 * WREN says the briefing, each stage's instruction and the closing line,
 * word for word as written here (scripts/wren-voice-scripts/mission19ext.mjs),
 * and every piece of answer feedback and each debrief question (voice.ts
 * builds those lines from this file; content.test.ts checks them against the
 * script). Spoken text follows scripts/lint-wren-voice-scripts.mjs: no quote
 * marks, no handles or symbols, no capitals for stress, short sentences, and
 * no spoken line opens on a name. */

import type { ExplorersExtension } from "./types";

export const CASE19_EXTENSION: ExplorersExtension = {
  caseNo: 19,
  caseId: "explorers-m19",
  title: "Break the Chain",
  minutes: 15,
  solidify: "An inbox where recon made the bait personal, four slips to match to the layer that catches them, and a friend's account to take command of when it starts spreading a scam. The same skills as the case, a step harder.",
  skills: [
    "An attack is a chain: break one link, and the rest can't follow",
    "Defence in depth: when one layer fails, the next one catches it",
    "Take command: contain it, tell an adult, recover, report",
  ],

  briefing: {
    text: "Welcome back, Agent. You closed Attack Chain, but a new campaign is running, and Tom's football team is its target. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",
    voice: "/audio/wren/m19-ext-briefing.mp3",
    plan: [
      "The lure: file six messages. Some were built from recon on Tom's team.",
      "Stack the layers: four slips. Pick the layer that catches each one, then say why.",
      "Take command: help Tom when his account starts spreading a scam.",
    ],
  },

  stages: [
    /* --------------------------------------------- stage 1: the lure */
    {
      kind: "inbox",
      id: "lure",
      title: "The lure",
      minutes: 5,
      instruction:
        "First, the lure. Someone has done their recon on Tom's football team, so the bait knows real names and real times. Open each message, notice the feeling, check the address, then file it.",
      voice: "/audio/wren/m19-ext-s1.mp3",
      app: "MAIL",
      owner: "TOM'S PHONE",
      messages: [
        {
          id: "moved",
          fromName: "Coach Reid",
          address: "coach.reid@myschool-matchday.net",
          subject: "Saturday's match has moved",
          body: "Hi Tom, Saturday's match against Hillside has moved to 10am. The team photos are up too. Sign in at the link below to see yours.",
          link: "myschool-matchday.net/photos",
          feeling: "calm",
          real: false,
          feelingNote: "It's calm and friendly, with his name, his coach and his match. That's recon at work. The bait feels personal.",
          addressNote: "But the last two chunks are myschool-matchday.net, a stranger. The real school is myschool.com.",
        },
        {
          id: "kit",
          fromName: "School Office",
          address: "office@myschool.com",
          subject: "Kit check before Saturday",
          body: "Reminder: football kit must be named and in school by Friday, or it can't go on the coach. Thank you!",
          feeling: "rush",
          real: true,
          feelingNote: "It pushes a little rush, with a Friday deadline. Real messages can be in a hurry too.",
          addressNote: "The last two chunks are myschool.com, the real school. And it asks for nothing but kit.",
        },
        {
          id: "locked",
          fromName: "GameHub Security",
          address: "security@gamehub.com.lock-notice.net",
          subject: "Your account is locked",
          body: "We saw a strange sign-in. Your account is locked until you verify it. Click here within 10 minutes.",
          link: "gamehub.com.lock-notice.net/verify",
          feeling: "fear",
          real: false,
          feelingNote: "It pushes fear and rush, with a locked account and a ten-minute clock.",
          addressNote: "The last two chunks are lock-notice.net, a stranger. gamehub.com is just glued on the front.",
        },
        {
          id: "signin",
          fromName: "PixelPlay",
          address: "alerts@pixelplay.com",
          subject: "A new sign-in from a laptop",
          body: "Someone signed in to your account from a new laptop. If this wasn't you, open the PixelPlay app yourself and change your password.",
          feeling: "fear",
          real: true,
          feelingNote: "It pushes fear: someone might be in his account. That's a real worry, so it feels urgent.",
          addressNote: "The last two chunks are pixelplay.com, the real owner. And it sends him to the app himself, with nothing to tap.",
        },
        {
          id: "prize",
          fromName: "StreamBox Rewards",
          address: "rewards@streambox-teamprize.net",
          subject: "Your team has won!",
          body: "Well done to the whole football team! You've each won a year of StreamBox. Just pay a small fee at the link to claim it.",
          link: "streambox-teamprize.net/claim",
          feeling: "greed",
          real: false,
          feelingNote: "It pushes greed: a prize for the whole team, if he pays first. That's the oldest scam there is.",
          addressNote: "The last two chunks are streambox-teamprize.net, a name a stranger made up. The real StreamBox is streambox.com.",
        },
        {
          id: "summary",
          fromName: "SnugVault",
          address: "hello@snugvault.com",
          subject: "Your monthly summary",
          body: "Your vault has 32 passwords saved, and nothing needs doing this month.",
          feeling: "calm",
          real: true,
          feelingNote: "No fear, no prize and no clock. It just says how things are.",
          addressNote: "The last two chunks are snugvault.com, the real owner. Real, and calm.",
        },
      ],
      solved:
        "Inbox filed. Two fakes pushed hard, and one fake felt calm, because recon made it personal. The address told you who sent each one. Stop the lure, and the chain breaks at stage two.",
    },

    /* --------------------------------------------- stage 2: stack the layers */
    {
      kind: "verdict",
      id: "layers",
      title: "Stack the layers",
      minutes: 5,
      instruction:
        "Now the layers. Everyone slips one day, and here are four slips from Tom's team. For each one, pick the layer that catches it, then pick the reason why.",
      voice: "/audio/wren/m19-ext-s2.mp3",
      noun: "slip",
      ask: "Which layer catches it?",
      right: "Right. Now, why?",
      items: [
        {
          id: "phished",
          evidence: {
            meta: "KAI'S GAME ACCOUNT",
            text: "Kai typed his password into a fake sign-in page. Ten minutes later, someone tries it from another country.",
          },
          choices: [
            { text: "Two-step verification", correct: true },
            { text: "A backup of his files" },
            { text: "A smaller public footprint" },
          ],
          hint: "Not quite. His password is already gone. Which layer is still standing?",
          reasons: [
            { text: "Backups stop strangers from signing in", why: "Backups save his files if they're lost. They don't stop a login." },
            { text: "Two-step makes his password longer", why: "It doesn't change the password at all. It adds a second check." },
            { text: "The code on his phone blocks the login", correct: true, why: "Right. The stranger has the password, but not the code. The login fails." },
            { text: "A small footprint hides his password from view", why: "A small footprint starves recon. It can't hide a password he's already typed in." },
          ],
        },
        {
          id: "reused",
          evidence: {
            meta: "MIA'S ACCOUNTS",
            text: "Mia uses one password for a quiz site and for her email. The quiz site's logins leak.",
          },
          choices: [
            { text: "A backup of all her photos and files" },
            { text: "Keeping every one of her apps updated" },
            { text: "A different password for every site", correct: true },
          ],
          hint: "Not quite. Think about why one leak became two problems.",
          reasons: [
            { text: "One leak then can't open her email", correct: true, why: "Right. Different passwords keep a leak small. The quiz password opens the quiz site, and nothing else." },
            { text: "Updates change every password for her", why: "Updates close holes in apps. They don't touch her passwords." },
            { text: "Photos are what attackers want most", why: "Not here. The leak was a password, and the danger is her email." },
            { text: "Quiz sites never leak if they're updated", why: "Any site can leak. That's why her other passwords must be different." },
          ],
        },
        {
          id: "locked",
          evidence: {
            meta: "THE TEAM'S SHARED LAPTOP",
            text: "A nasty file locks every document on it, including the season's match videos.",
          },
          choices: [
            { text: "Two-step verification on the laptop" },
            { text: "A backup kept somewhere else", correct: true },
            { text: "A longer, stronger password" },
          ],
          hint: "Not quite. Nobody signed in this time. The files themselves are stuck.",
          reasons: [
            { text: "Two-step stops nasty files from opening", why: "Two-step guards a login. It can't unlock files that are already locked." },
            { text: "Longer passwords unlock files faster", why: "A password can't undo a locked file. A copy somewhere else can." },
            { text: "Locked files always unlock themselves in a week", why: "They don't. Without a copy, the videos could be gone." },
            { text: "A copy kept elsewhere is still safe", correct: true, why: "Right. Even a disaster isn't the end. Restore the copy, and the season's back." },
          ],
        },
        {
          id: "update",
          evidence: {
            meta: "TOM'S TABLET",
            text: "An old app on it has a known hole. The fix came out last month, but he never installed it.",
          },
          choices: [
            { text: "A backup of his tablet" },
            { text: "Installing updates", correct: true },
            { text: "Two-step verification" },
          ],
          hint: "Not quite. The fix already exists. What's missing?",
          reasons: [
            { text: "Backups patch holes in old apps", why: "Backups save copies. They don't close a hole." },
            { text: "Updates close holes that are already known", correct: true, why: "Right. Once a hole is known, crooks look for it. The update shuts it." },
            { text: "Two-step stops apps from having holes", why: "Two-step guards his login, not the app itself." },
            { text: "Old apps are safer, because crooks have forgotten them", why: "The opposite. Known holes in old apps are exactly what crooks look for." },
          ],
        },
      ],
      solved:
        "Four slips, four layers: two-step, a different password for every site, a backup and an update. None of them is perfect alone. Stacked, no single slip is fatal.",
    },

    /* --------------------------------------------- stage 3: take command */
    {
      kind: "response",
      id: "command",
      title: "Take command",
      minutes: 5,
      instruction:
        "Last stage, Agent. One link got through. Tom's account is sending a scam to his own team, and he's forwarded it to you. Take command with him, one step at a time.",
      voice: "/audio/wren/m19-ext-s3.mp3",
      friend: "Tom",
      forwarded: {
        fromName: "Tom's account",
        address: "sent to the football team chat",
        body: "Free match tickets for the whole team! Grab yours at the link before they're gone.",
        link: "free-team-tickets.net/grab",
      },
      friendSays: "I never sent that! Three people have already asked me about it. What do I do?",
      steps: [
        {
          id: "stage",
          prompt: "First, read the chain. Which stage is this attack at now?",
          options: [
            {
              text: "Recon, they're still quietly studying the team",
              outcome: "He treats it as an early warning, and waits. The links keep going out.",
              why: "Recon is quiet research. Messages he never sent mean someone is already in.",
            },
            {
              text: "Spread, his account is reaching his friends",
              correct: true,
              outcome: "He sees it for what it is. Someone is in, and using him to reach the team.",
              why: "Right. Messages he never sent mean spread, and spread rewards speed.",
            },
            {
              text: "Lure, it's bait aimed at Tom himself",
              outcome: "He looks for bait in his own inbox. Meanwhile, his account keeps sending.",
              why: "The bait isn't aimed at him. It's coming from him, so someone is already in.",
            },
            {
              text: "Harvest, someone is taking his files",
              outcome: "He checks his files, and they're fine. The links keep going out.",
              why: "Harvest is taking. This is his account reaching others. That's spread.",
            },
          ],
          log: "Read the stage: spread.",
        },
        {
          id: "contain",
          prompt: "Speed matters now. What's the very first move?",
          options: [
            {
              text: "Wait and see if it all stops on its own",
              outcome: "Overnight, the link reaches two more team chats.",
              why: "Waiting lets it roll through his contacts. Contain it first.",
            },
            {
              text: "Delete the chat app from his phone",
              outcome: "The app's gone from his phone, but the stranger is still in the account.",
              why: "Deleting the app doesn't throw anyone out. Logging out everywhere does.",
            },
            {
              text: "Log out everywhere, and disconnect it",
              correct: true,
              outcome: "Every session ends, the stranger's too. The links stop.",
              why: "Right. Contain it first, and stop the bleeding.",
            },
            {
              text: "Try ten different fixes, all at once",
              outcome: "He changes things in a panic, and locks himself out.",
              why: "Panic causes mistakes. Take it in order.",
            },
          ],
          log: "Contained: logged out everywhere.",
        },
        {
          id: "tell",
          prompt: "The links have stopped. What comes next?",
          options: [
            {
              text: "Tell a trusted adult straight away",
              correct: true,
              outcome: "His mum comes straight over. Now he isn't handling it alone.",
              why: "Right. A real incident is never handled alone.",
            },
            {
              text: "Sort out the rest alone, so nobody finds out",
              outcome: "He gets halfway, then gets stuck, with nobody to ask.",
              why: "Hiding it means no help. Tell a trusted adult.",
            },
            {
              text: "Carry on as normal, it's contained now",
              outcome: "The stranger may still have his password, and nobody knows.",
              why: "Contained isn't fixed. Next, tell an adult.",
            },
            {
              text: "Find out who did it, and get them back",
              outcome: "Now he's the one breaking rules, and the account still isn't safe.",
              why: "Getting even isn't in the plan. Telling a trusted adult is.",
            },
          ],
          log: "Told his mum.",
        },
        {
          id: "recover",
          prompt: "His mum is with him now. How do they get the account back safely?",
          options: [
            {
              text: "Change it back to his old favourite password",
              outcome: "The old password might be the very one that leaked.",
              why: "A leaked password is no lock at all. Make a new, unique one.",
            },
            {
              text: "Use the same password as his game account",
              outcome: "Now one leak would open two accounts.",
              why: "Reusing it spreads the risk. Every site gets its own.",
            },
            {
              text: "Log back in, and change nothing",
              outcome: "The stranger's password still works. They're back by teatime.",
              why: "Nothing changed means nothing fixed. Recover properly.",
            },
            {
              text: "New password, clean device, two-step on",
              correct: true,
              outcome: "The account is his again, with a second lock this time.",
              why: "Right. Change it from a device you trust, then add a layer, so one stolen password can't do this again.",
            },
          ],
          log: "Recovered: a new password from a clean device, two-step on.",
        },
        {
          id: "report",
          prompt: "Account back, two-step on. One move left. What is it?",
          options: [
            {
              text: "Post the link again, so people know what to avoid",
              outcome: "The scam link goes round one more time, from him.",
              why: "Sharing the link spreads it. Report it instead.",
            },
            {
              text: "Report it with the platform's report button",
              correct: true,
              outcome: "The platform can trace the scam, and protect the others it hit.",
              why: "Right. Reporting it helps the platform stop the campaign reaching anyone else.",
            },
            {
              text: "Nothing, the account is back to normal",
              outcome: "The campaign moves on to the next team.",
              why: "His account is fixed, but the campaign isn't. Report it.",
            },
            {
              text: "Reply to the scammer, to say he's been caught",
              outcome: "The scammer learns which account noticed.",
              why: "Never answer back. Report it, and let the platform act.",
            },
          ],
          log: "Reported it to the platform.",
        },
      ],
      solved:
        "Command complete. He read the stage, contained it, told an adult, recovered with two-step on, and reported it. Calm, in order, and never alone.",
    },
  ],

  /* Shown in this order, never shuffled. The right one sits second, first,
   * fourth, third and first; content.test.ts keeps it varied. */
  reflection: [
    {
      q: "Why does stopping the lure stop the whole campaign, not just one message?",
      skill: "An attack is a chain",
      options: [
        { text: "Attackers give up after one failed message", reason: "Some don't. But without the lure, the next stage has nothing to stand on." },
        { text: "Each stage needs the one before it", correct: true, reason: "Right. No lure means no access, and no access means nothing to harvest or spread." },
        { text: "The lure is the only stage that's against the law", reason: "Every stage is wrong. The lure matters because the rest depend on it." },
        { text: "Filing it deletes the attacker's other messages", reason: "Filing deletes nothing. It's the broken link that stops them." },
      ],
    },
    {
      q: "The fake coach message was calm, and it knew real names. Why was that more dangerous, not less?",
      skill: "Recon makes bait personal",
      options: [
        { text: "Recon made it personal, so his guard dropped", correct: true, reason: "Right. Real names and real times feel safe. That's why the address decides." },
        { text: "Calm messages are always fake, so it should have been obvious", reason: "Plenty of calm messages are real. This one was fake, and the address showed it." },
        { text: "It arrived on a school day", reason: "The day means nothing. The real names are what made it dangerous." },
        { text: "Real coaches never send messages", reason: "They do. That's what made the fake one believable." },
      ],
    },
    {
      q: "With two-step on, a stolen password still can't get into Kai's account. What does that show?",
      skill: "Defence in depth",
      options: [
        { text: "His password must have been very long", reason: "Long or not, it was stolen. Something else held the door." },
        { text: "Stolen passwords stop working after ten minutes", reason: "They don't. The second lock is what stopped it." },
        { text: "Strangers can't sign in from another country", reason: "They can. The code from his phone is what they didn't have." },
        { text: "When one layer fails, the next one catches it", correct: true, reason: "Right. The password layer failed, and two-step caught it. No single slip is fatal." },
      ],
    },
    {
      q: "Why did logging out everywhere have to come before anything else?",
      skill: "Spread rewards speed",
      options: [
        { text: "It deletes the messages he didn't send", reason: "The messages stay sent. Logging out stops new ones." },
        { text: "Adults can't help until it's done", reason: "An adult can help at any time. Containing it first just stops the spread." },
        { text: "Every minute, the link reaches more people", correct: true, reason: "Right. Spread is a race. Contain it first, and the fewest friends get pulled in." },
        { text: "It changes his password for him automatically", reason: "It doesn't change anything. It throws everyone out, the stranger too." },
      ],
    },
    {
      q: "The links had already stopped. Why did Tom still tell a trusted adult?",
      skill: "Take command, never alone",
      options: [
        { text: "An adult helps him recover and report it properly", correct: true, reason: "Right. Contained isn't finished. An adult helps him recover, and makes sure it's reported." },
        { text: "Adults are always better with computers than children", reason: "Not always. But a real incident is never handled alone." },
        { text: "It's a rule, with no real reason behind it", reason: "There's a real reason. An adult helps with the recovery and the report." },
        { text: "Telling an adult closes his account for good", reason: "It doesn't. It gets him help to make it safe again." },
      ],
    },
  ],

  debrief: {
    proved: [
      "You filed six messages in a mixed inbox, including a calm fake that recon made personal.",
      "You matched four slips to the layer that catches each one: defence in depth.",
      "You took command of Tom's account: the stage read, contained, an adult told, recovered and reported.",
    ],
    text: "Chain broken, Agent. You saw through the lure, stacked the layers, and took command when one link got through. Calm, in order, and never alone. Extension done.",
    voice: "/audio/wren/m19-ext-debrief.mp3",
  },
};
