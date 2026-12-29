/* Case 012 Extension: Unsealed (Cyber Explorers, ages 11-14).
 *
 * Optional, about 15 minutes, offered once Case 012 (Man in the Middle) is
 * closed. PACKRAT has a new nest: the free Wi-Fi in a train station café.
 * Entirely new evidence, a step harder than the case, and ONLY the skills of
 * this case and the ones before it:
 *   - simple ciphers fall: a slide of the alphabet has only twenty-five
 *     settings, so anyone can try them all in a minute;
 *   - the padlock seals the journey (a sealed envelope), no padlock is a
 *     postcard anyone on the way can read, and end-to-end means only the two
 *     phones can read it, not even the app company. The padlock promises the
 *     road, not that the site is honest;
 *   - unknown network and no padlock: never both. Known road (phone data,
 *     home Wi-Fi) or sealed envelope, always at least one. A network's name
 *     is whatever someone typed, and staff can't vouch for it;
 *   - sealing protects from now on and can't unsend the past, so a password
 *     that crossed as a postcard is changed (on a known road), and a reused
 *     one gets a new, different password and a second lock (Cases 003, 011).
 * Everything is pretend. PixelPlay and GameHub are the course's own; Grace,
 * Hugo, the forum and the network names are made up.
 *
 * FACT TABLE (every stage, hint and debrief line is written from this):
 *   Grace and Hugo are waiting at a train station café for the train home
 *   from a school trip. The café's free Wi-Fi is STATION_FREE_WIFI, and
 *   PACKRAT is on it. Grace has phone data left. Her chat app is end-to-end
 *   encrypted.
 *   Stage 1, seven journeys over the station Wi-Fi. Postcards 3: quiz
 *   answers (quiz site, no padlock), a comment with her full name and school
 *   (trip blog, no padlock), a secret note scrambled with a slide of nine
 *   (coding club page, no padlock). Sealed envelopes 2: history homework
 *   (school portal, padlock), a search for volcano books (library
 *   catalogue, padlock). End-to-end 2: a message to her cousin (chat app),
 *   a video call with her dad (video call app).
 *   Stage 2, four calls. Mum: tell her mum which train, in the end-to-end
 *   chat, on the free Wi-Fi (send it). Forum: sign in to her old game forum,
 *   no padlock (switch to phone data first). Two networks: a second one,
 *   STATION_WIFI_OFFICIAL, appears; the train times page has the padlock
 *   (either network is fine). Club: the club's secret meeting place on the
 *   club page, no padlock, scrambled with a slide of seventeen (not safe:
 *   send it in the end-to-end chat instead).
 *   Stage 3, Hugo signed in to his old racing game forum at 8.40 this
 *   morning on STATION_FREE_WIFI, on a page with no padlock. It's the same
 *   password as his GameHub account. Steps: assume it was read; change it on
 *   phone data or his own Wi-Fi at home; GameHub gets a new, different
 *   password from his password manager and a second lock; warn the trip
 *   group: no padlock on free Wi-Fi means phone data.
 *
 * WREN says the briefing, each stage's instruction and the closing line,
 * word for word as written here (scripts/wren-voice-scripts/mission12ext.mjs),
 * and every piece of answer feedback and each debrief question (voice.ts
 * builds those lines from this file; content.test.ts checks them against the
 * script). Spoken text follows scripts/lint-wren-voice-scripts.mjs: no quote
 * marks, no handles or symbols, no capitals for stress, short sentences, and
 * no spoken line opens on a name. */

import type { ExplorersExtension } from "./types";

export const CASE12_EXTENSION: ExplorersExtension = {
  caseNo: 12,
  caseId: "explorers-m12",
  title: "Unsealed",
  minutes: 15,
  solidify: "Seven journeys to sort, four calls at a station café, and a friend whose password has already gone. The same skills as the case, a step harder.",
  skills: [
    "Simple ciphers fall: a slide has only twenty-five settings",
    "The padlock seals the journey: postcard, envelope or end-to-end",
    "Unknown network and no padlock: never both at once",
  ],

  briefing: {
    text: "Welcome back, Agent. You closed Man in the Middle, but PACKRAT has found a new nest: the free Wi-Fi in a train station café. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",
    voice: "/audio/wren/m12-ext-briefing.mp3",
    plan: [
      "Postcard or envelope: sort seven journeys by who can read them on the way.",
      "Café calls: make four safe moves at the station, then say why.",
      "Already sent: help Hugo after his password crossed as a postcard.",
    ],
  },

  stages: [
    /* --------------------------------------------- stage 1: postcard or envelope */
    {
      kind: "sort",
      id: "journeys",
      title: "Postcard or envelope",
      minutes: 5,
      instruction:
        "A new nest, Agent. PACKRAT is sitting in a train station café, on its free Wi-Fi. Grace is there too, waiting for the train home from a school trip. Sort everything she sends by how it travels: a postcard, a sealed envelope, or end-to-end.",
      voice: "/audio/wren/m12-ext-s1.mp3",
      noun: "journeys",
      bins: [
        { id: "postcard", label: "Postcard", hint: "he reads every word" },
        { id: "sealed", label: "Sealed envelope", hint: "padlock: gibberish to him" },
        { id: "e2e", label: "End-to-end", hint: "only the two phones" },
      ],
      items: [
        {
          id: "quiz",
          meta: "QUIZ SITE · NO PADLOCK",
          text: "Her answers to tonight's science quiz",
          bin: "postcard",
          why: "No padlock, so it travels as a postcard. Every machine on the way can read her answers, and PACKRAT keeps them.",
          hint: "Look for a seal first. Is there a padlock, or end-to-end, anywhere on this one?",
        },
        {
          id: "portal",
          meta: "SCHOOL PORTAL · PADLOCK SHOWING",
          text: "Her history homework, uploaded for Monday",
          bin: "sealed",
          why: "The padlock seals the journey. On the way, it's gibberish to PACKRAT. The school reads it once it arrives.",
          hint: "Something seals this one. Now think about who reads it when it arrives.",
        },
        {
          id: "cousin",
          meta: "CHAT APP · END-TO-END ENCRYPTED",
          text: "A message to her cousin about the weekend",
          bin: "e2e",
          why: "End-to-end, phone to phone. Only Grace and her cousin can read it. Not PACKRAT, and not even the app company.",
          hint: "Read what the chat app promises. Who is able to read it at the far end?",
        },
        {
          id: "blog",
          meta: "TRIP BLOG · NO PADLOCK",
          text: "A comment with her full name and her school",
          bin: "postcard",
          why: "No padlock, so her name and school cross the room as a postcard. PACKRAT collects crumbs like these.",
          hint: "Check the label. Is anything sealing this journey at all?",
        },
        {
          id: "call",
          meta: "VIDEO CALL APP · END-TO-END ENCRYPTED",
          text: "A video call with her dad",
          bin: "e2e",
          why: "End-to-end again. Only the two phones on the call can see it. To PACKRAT, it's noise.",
          hint: "Read what the app promises. Who is able to see the call?",
        },
        {
          id: "club",
          meta: "CODING CLUB PAGE · NO PADLOCK",
          text: "A secret note, scrambled with a slide of nine letters",
          bin: "postcard",
          why: "A slide has only twenty-five settings. PACKRAT tries them all in a minute, and the page has no padlock anyway. Still a postcard.",
          hint: "Scrambled isn't the same as sealed. How long would it take to try every slide?",
        },
        {
          id: "library",
          meta: "LIBRARY CATALOGUE · PADLOCK SHOWING",
          text: "A search for books about volcanoes",
          bin: "sealed",
          why: "The padlock seals even a dull search. It crosses the nest as gibberish, and only the library reads it.",
          hint: "There is a seal here. Who gets to read it once it arrives?",
        },
      ],
      solved:
        "Seven journeys sorted. Three postcards he could read, two sealed envelopes, and two end-to-end. A scrambled note is still a postcard. Only a real seal keeps PACKRAT out.",
    },

    /* --------------------------------------------- stage 2: café calls */
    {
      kind: "verdict",
      id: "calls",
      title: "Café calls",
      minutes: 4,
      instruction: "Now the café calls. Each card is something Grace wants to do at the station. Pick the safe move, then pick the reason why.",
      voice: "/audio/wren/m12-ext-s2.mp3",
      context: {
        title: "At the station",
        lines: [
          "The café's free Wi-Fi is called STATION_FREE_WIFI, and PACKRAT is on it.",
          "Grace has phone data left: a road she knows.",
          "Her chat app is end-to-end encrypted.",
        ],
      },
      noun: "call",
      ask: "Which is the safe move?",
      right: "Right. Now, why?",
      items: [
        {
          id: "mum",
          evidence: {
            meta: "CHAT APP · END-TO-END ENCRYPTED",
            text: "Grace wants to tell her mum which train she's catching. She's on the station's free Wi-Fi.",
          },
          choices: [
            { text: "Wait and send it from home, free Wi-Fi is never safe" },
            { text: "Send it now, on the station's free Wi-Fi", correct: true },
            { text: "Ask the café staff if it's safe" },
          ],
          hint: "Not quite. Check what's protecting the message itself, not just the network.",
          reasons: [
            { text: "Station Wi-Fi is always run by the station", why: "Not always. Whoever named the network runs it. It could be a laptop in the corner." },
            { text: "Short messages are too small to read", why: "Size doesn't matter. A short postcard is read just as easily as a long one." },
            { text: "End-to-end stays gibberish on any road", correct: true, why: "Right. Sealing exists for roads you don't control. To PACKRAT, her message is only noise." },
            { text: "Café staff check their Wi-Fi every morning", why: "The staff didn't wire it, and they can't see who's snooping. Padlocks vouch for journeys. People can't." },
          ],
        },
        {
          id: "forum",
          evidence: {
            meta: "OLD GAME FORUM · SIGN-IN PAGE, NO PADLOCK",
            text: "Grace wants to sign in to her old game forum and read her messages. The sign-in page shows no padlock.",
          },
          choices: [
            { text: "Switch to phone data, then sign in", correct: true },
            { text: "Sign in quickly, it's a minute" },
            { text: "Join the network with the strongest signal" },
          ],
          hint: "Not quite. This page has no seal at all. Is there anything else she can change?",
          reasons: [
            { text: "Phone data is a road she knows well", correct: true, why: "Right. The page still has no padlock, so the road has to be hers. Known road or sealed envelope, always one." },
            { text: "A minute is too quick for anyone to read", why: "A minute is plenty. A postcard is read the moment it passes the nest." },
            { text: "Phone data puts a padlock on the page", why: "It doesn't. The page is still unsealed. What changes is the road it travels." },
            { text: "Strong signal means a safe network", why: "Signal is about distance. It says nothing about who runs the network." },
          ],
        },
        {
          id: "networks",
          evidence: {
            meta: "TWO NETWORKS · BOTH SAY STATION",
            text: "A second network appears: STATION_WIFI_OFFICIAL. Grace only wants the train times page, and it shows the padlock.",
          },
          choices: [
            { text: "Join the one called OFFICIAL, it must be the station's" },
            { text: "Neither, station Wi-Fi is never safe" },
            { text: "Either: the train times page is padlocked", correct: true },
          ],
          hint: "Not quite. Think about what a network's name can prove, and what this page already has.",
          reasons: [
            { text: "Official in a name means the station set it up", why: "Anyone can type official into a network name. A laptop on the next table could." },
            { text: "Train times are dull to PACKRAT", why: "He keeps everything, dull or not. Something else protects this page." },
            { text: "Two networks means both are probably safe", why: "Two names prove nothing about either one." },
            { text: "The padlock seals it on either road", correct: true, why: "Right. A network's name proves nothing. The padlock seals the journey, whoever runs the road." },
          ],
        },
        {
          id: "club",
          evidence: {
            meta: "CODING CLUB PAGE · NO PADLOCK",
            text: "The club wants to post its secret meeting place on the club page, which has no padlock. The plan: scramble it first, with a slide of seventeen letters.",
          },
          choices: [
            { text: "Fine, seventeen is a big slide" },
            { text: "Send it in the end-to-end chat instead", correct: true },
            { text: "Fine, as long as nobody knows the slide" },
          ],
          hint: "Not quite. Scrambled isn't the same as sealed. Which choice really seals it?",
          reasons: [
            { text: "Seventeen takes a computer days to try", why: "Seconds, not days. Whatever the slide, there are only twenty-five to try." },
            { text: "There are only twenty-five slides to try", correct: true, why: "Right. Anyone can try every slide in a minute. The chat's end-to-end seal can't be broken that way." },
            { text: "Secret slides can't be guessed by strangers", why: "Nobody needs to guess it. Trying all twenty-five finds it in a minute." },
            { text: "End-to-end chats scramble with bigger slides", why: "End-to-end doesn't slide letters at all. Modern seals use maths, with far too many keys to ever try." },
          ],
        },
      ],
      solved:
        "Four calls, all safe. A sealed chat on a strange road, phone data for an open page, a padlock on either network, and no slide ciphers. Known road or sealed envelope, always one.",
    },

    /* --------------------------------------------- stage 3: already sent */
    {
      kind: "response",
      id: "sent",
      title: "Already sent",
      minutes: 6,
      instruction:
        "Last stage, Agent. Hugo is on the trip too, and he's just messaged you. He signed in somewhere this morning, on the station Wi-Fi. Help him, one step at a time.",
      voice: "/audio/wren/m12-ext-s3.mp3",
      friend: "Hugo",
      forwarded: {
        fromName: "Screenshot",
        address: "the racing forum's sign-in page",
        body: "Sign in to the forum. Username and password typed in at 8.40 this morning. No padlock in the address bar. Network: STATION_FREE_WIFI.",
      },
      friendSays: "I signed in to my old racing forum while we waited this morning. I've only just noticed there's no padlock. And it's the same password I use for GameHub. Have I messed up?",
      steps: [
        {
          id: "read",
          prompt: "Hugo's password crossed the station Wi-Fi as a postcard. What should he assume?",
          options: [
            {
              text: "Nothing happened, it was only a racing forum",
              outcome: "He relaxes, and the password stays exactly as it was.",
              why: "PACKRAT doesn't care what the forum is about. He keeps every postcard he can read.",
            },
            {
              text: "It was read and kept, so it has to change",
              correct: true,
              outcome: "He decides that password belongs to PACKRAT now, and plans to change it.",
              why: "Right. A postcard on an unknown road may well have been read. Assume it was.",
            },
            {
              text: "He's fine as long as he uses phone data from now on",
              outcome: "From now on, yes. But this morning's postcard has already passed the nest.",
              why: "Sealing protects from now on. It can't unsend what already went.",
            },
            {
              text: "Deleting the forum account will fix it",
              outcome: "The account goes, but the same password still opens GameHub.",
              why: "The password is the problem, and it's on another door too.",
            },
          ],
          log: "Assume the password was read.",
        },
        {
          id: "where",
          prompt: "Where should he change the password?",
          options: [
            {
              text: "Right now, on the station Wi-Fi, before anyone uses it",
              outcome: "The new password crosses the same nest, on the same unsealed page.",
              why: "Unknown road and no padlock, again. Never both.",
            },
            {
              text: "On the station Wi-Fi, in a private browser window",
              outcome: "A private window only hides his history on the phone. The journey is still a postcard.",
              why: "Private windows don't seal anything. Only the padlock does.",
            },
            {
              text: "On phone data, or on his own Wi-Fi at home",
              correct: true,
              outcome: "He switches to phone data before he types a single letter.",
              why: "Right. The page still has no padlock, so the road has to be one he knows.",
            },
            {
              text: "Wait a month, until it's forgotten",
              outcome: "A month later, the old password still works for whoever kept it.",
              why: "Waiting only keeps the door open for longer.",
            },
          ],
          log: "Change it on phone data, a road he knows.",
        },
        {
          id: "gamehub",
          prompt: "His GameHub account has the same old password. What does he do there?",
          options: [
            {
              text: "A new, different password, plus the second lock",
              correct: true,
              outcome: "His GameHub account gets its own new password from his password manager, and two-step sign-in.",
              why: "Right. One read password should open nothing else. Different passwords, and a second lock.",
            },
            {
              text: "Use the forum's new password there too, to keep it simple",
              outcome: "Now one password guards both doors again.",
              why: "One key on two doors means one leak opens both.",
            },
            {
              text: "Leave it, PACKRAT only saw the forum page",
              outcome: "The password he saw fits GameHub too.",
              why: "Reused passwords travel. One read on the forum is one read everywhere it's used.",
            },
            {
              text: "Add a number to the end of the old one",
              outcome: "The rig tries the old password with every number on the end.",
              why: "A new number on an old password fools nobody.",
            },
          ],
          log: "GameHub: a new, different password and a second lock.",
        },
        {
          id: "warn",
          prompt: "Hugo wants to warn the trip group chat. Which message helps most?",
          options: [
            {
              text: "Never use free Wi-Fi again, for anything at all",
              outcome: "People ignore it. Sealed pages on free Wi-Fi are fine, and they know it.",
              why: "Too big a rule gets broken. The real one is small enough to keep.",
            },
            {
              text: "Tell the café staff to fix their Wi-Fi",
              outcome: "The staff can't see the snooping. They didn't wire the network.",
              why: "Padlocks vouch for journeys. People can't.",
            },
            {
              text: "Turn off your phones until we get home",
              outcome: "Nobody does, and Grace can't tell her mum which train she's on.",
              why: "Hiding isn't the fix. Sealing the journey is.",
            },
            {
              text: "No padlock on free Wi-Fi? Switch to phone data",
              correct: true,
              outcome: "Everyone gets one small rule they can keep: look for the padlock, or switch the road.",
              why: "Right. Unknown road and no padlock, never both at once.",
            },
          ],
          log: "Warn the group: no padlock on free Wi-Fi means phone data.",
        },
      ],
      solved:
        "Fixed, and the group is warned. Hugo couldn't unsend the postcard, but he made it worthless: new passwords, changed on a road he knows, and a second lock.",
    },
  ],

  /* Shown in this order, never shuffled. The right one sits third, first,
   * fourth, second and third; content.test.ts keeps it varied. */
  reflection: [
    {
      q: "The club's note was scrambled with a slide of seventeen. Why was it still not safe?",
      skill: "Simple ciphers fall",
      options: [
        { text: "Seventeen is too small a number for a slide", reason: "No slide is big enough. Seventeen or three, there are still only twenty-five to try." },
        { text: "Scrambled notes are against the club rules", reason: "Rules aren't the problem. The scrambling is just too easy to undo." },
        { text: "Anyone can try all twenty-five slides", correct: true, reason: "Right. A secret with twenty-five possibilities isn't a secret for long." },
        { text: "The slide was on the page too", reason: "It wasn't, and nobody needed it. Trying every slide finds it in a minute." },
      ],
    },
    {
      q: "What did the padlock on the school portal promise Grace?",
      skill: "The padlock seals the road",
      options: [
        { text: "Nobody on the way could read her homework", correct: true, reason: "Right. The journey is sealed. That's the padlock's promise, and its only one." },
        { text: "The school's website is honest and safe", reason: "The padlock seals the road, not the place it leads to. Honest is a different check." },
        { text: "Not even the school can read her homework", reason: "The school reads it once it arrives. That's who she sent it to." },
        { text: "Her homework would upload faster on free Wi-Fi", reason: "Padlocks don't change speed. They change who can read the journey." },
      ],
    },
    {
      q: "Why couldn't even the chat app company read Grace's message to her cousin?",
      skill: "End-to-end",
      options: [
        { text: "The company promised never to look at chats", reason: "A promise is not a seal. End-to-end means the company couldn't look, even if it wanted to." },
        { text: "Free Wi-Fi scrambles chats by itself", reason: "Free Wi-Fi seals nothing. The chat app did the sealing." },
        { text: "Her cousin deleted it as soon as she read it", reason: "Deleting comes after. The message was sealed the whole way there." },
        { text: "Only the two phones can unlock the message", correct: true, reason: "Right. Phone to phone. Nobody in the middle can read it, not even the app." },
      ],
    },
    {
      q: "The old forum had no padlock. Why was phone data enough for Grace to sign in?",
      skill: "Never both",
      options: [
        { text: "Phone data adds its own padlock to every page", reason: "It doesn't. The page stays unsealed. The road is what changed." },
        { text: "It's a road she knows, not a stranger's", correct: true, reason: "Right. Known road or sealed envelope: you always need at least one." },
        { text: "Phone data is far too fast for a snooper", reason: "Speed doesn't stop reading. Who runs the road does." },
        { text: "Forum passwords don't matter much", reason: "Every password matters, on every road." },
      ],
    },
    {
      q: "After switching to phone data, why did Hugo still change his password?",
      skill: "Sealing can't unsend",
      options: [
        { text: "Phone data resets passwords", reason: "It doesn't. Passwords only change when you change them." },
        { text: "The forum makes everyone change every week", reason: "Nothing like that happened. The postcard is the reason." },
        { text: "It had already crossed as a postcard", correct: true, reason: "Right. Sealing protects from now on. It can't unsend the past, so he made the old password worthless." },
        { text: "Passwords should be changed every single day", reason: "Not every day. He changed it because this one had been read." },
      ],
    },
  ],

  debrief: {
    proved: [
      "You sorted seven journeys: three postcards, two sealed envelopes and two end-to-end.",
      "You made four café calls, each with a known road or a sealed envelope.",
      "You helped Hugo after a postcard had gone: assume it was read, change it on a known road, and add a second lock.",
    ],
    text: "Every journey sealed, Agent. You told postcards from envelopes, made the café calls, and helped Hugo fix what had already gone. PACKRAT's nest is full of gibberish. Extension done.",
    voice: "/audio/wren/m12-ext-debrief.mp3",
  },
};
