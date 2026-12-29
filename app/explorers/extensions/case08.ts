/* Case 008 Extension: Too Perfect (Cyber Explorers, ages 11-14).
 *
 * Optional, about 16 minutes, offered once Case 008 (Catfish) is closed.
 * GHOSTWRITER is writing again: a pen pal called Mara, perfect for Tilly in
 * every way. Entirely new evidence, a step harder than the case, and ONLY
 * the skills of this case and the ones before it:
 *   - perfect writing proves nothing: machines write flawless messages, for
 *     free, so the old typo rule is out of date;
 *   - the whispers: the flattery flood, knowing facts but not you, best
 *     friends too fast, the perfect mirror, replies too fast to be felt, a
 *     crisis that sets up the ask (and Case 007: secrecy unplugs the people
 *     who would catch it);
 *   - whispers are clues, not proof, and they fade as machines improve;
 *   - check the writer, not the writing: does this person exist anywhere
 *     real? A quiz or asking are you a bot checks nothing;
 *   - hold the line: a kind, clear no; guilt in seconds is a script (Case
 *     006's payback lever); a private app, just us, gets you alone; never
 *     accuse, tell an adult and report.
 * Everything is pretend. PixelPlay is the course's own; Mara, Lantern Isle,
 * Fernbrook and Brindle Park are made up.
 *
 * FACT TABLE (every stage, hint and debrief line is written from this):
 *   Tilly goes to Fernbrook and draws dragons; she has never met Mara and
 *   never told her where she goes to school. Mara: moonlit_mara on
 *   PixelPlay, 0 mutual friends, claims to go to Brindle Park. Tilly's
 *   cousin Sam goes to Brindle Park.
 *   Stage 1. Mara's first message: saw the dragon drawing on the Lantern
 *   Isle fan page (ordinary); the best artist on the whole page (flattery
 *   flood); Brindle Park, right near Fernbrook (knows facts, not her);
 *   favourite character the lighthouse keeper (ordinary); already best
 *   friends (too fast). Her first week: dragons and Lantern Isle, basically
 *   twins (mirror); the new episode (ordinary); don't tell your mum about
 *   me (secrecy); data runs out tomorrow and mum won't top it up (crisis);
 *   night (ordinary). Six whispers.
 *   Stage 2, nine things Tilly noticed. Proves nothing 4: perfect spelling,
 *   says she goes to Brindle Park, a quiz answered perfectly, said no when
 *   asked if she was a bot. Whispers 3: loves everything Tilly loves, a
 *   long kind reply in four seconds after Tilly mentioned a bad day, best
 *   friend on the first day. Checked at the source 2: Sam says nobody at
 *   Brindle Park has that name; Tilly's mum checked the profile with her and
 *   found no mutual friends and no real-world links.
 *   Stage 3, two weeks in, the ask: a gift card code, and a private app,
 *   just us. Tilly says a kind, clear no; a guilt reply comes in three
 *   seconds; the source check settles it; the private app is to get her
 *   alone; she tells her mum and they report the account, which was running
 *   the same script on other students.
 *
 * WREN says the briefing, each stage's instruction and the closing line,
 * word for word as written here (scripts/wren-voice-scripts/mission08ext.mjs),
 * and every piece of answer feedback and each debrief question (voice.ts
 * builds those lines from this file; content.test.ts checks them against the
 * script). Spoken text follows scripts/lint-wren-voice-scripts.mjs: no quote
 * marks, no handles or symbols, no capitals for stress, short sentences. */

import type { ExplorersExtension } from "./types";

export const CASE08_EXTENSION: ExplorersExtension = {
  caseNo: 8,
  caseId: "explorers-m08",
  title: "Too Perfect",
  minutes: 16,
  solidify: "Six whispers under perfect writing, nine things to sort into clue or proof, and a friend to help when the ask arrives. The same skills as the case, a step harder.",
  skills: [
    "Perfect writing proves nothing: read the whispers instead",
    "Whispers are clues, not proof: check the writer at the source",
    "Hold the line: a kind, clear no, then an adult and a report",
  ],

  briefing: {
    text: "Welcome back, Agent. You closed Catfish, but GHOSTWRITER is writing again. This time it's a pen pal called Mara, and she's perfect for Tilly. A little too perfect. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",
    voice: "/audio/wren/m08-ext-briefing.mp3",
    plan: [
      "Read the whispers: tap every quiet clue in Mara's first message and her first week.",
      "Clue or proof: sort nine things Tilly noticed into proves nothing, a whisper, or checked at the source.",
      "Hold the line: help Tilly when Mara finally makes her ask.",
    ],
  },

  stages: [
    /* --------------------------------------------- stage 1: read the whispers */
    {
      kind: "spot",
      id: "whispers",
      title: "Read the whispers",
      minutes: 5,
      instruction:
        "A new pen pal has been messaging Tilly. Her writing is perfect, so the old typo rule is no use here. Tap every quiet whisper that something isn't right. Leave the ordinary lines alone.",
      voice: "/audio/wren/m08-ext-s1.mp3",
      docs: [
        {
          id: "first",
          app: "DM · FIRST MESSAGE",
          from: "moonlit_mara · 0 mutual friends",
          ask: "Tilly has never met Mara, and has never told her where she goes to school. Tap every whisper in Mara's first message.",
          tellLabel: "Whisper",
          fineLabel: "Ordinary",
          lines: [
            { id: "fanpage", text: "hiii! I saw your dragon drawing on the Lantern Isle fan page", why: "Ordinary. Plenty of real friendships start with a comment on a fan page. On its own, it says nothing." },
            { id: "talent", text: "you're so talented, honestly the best artist on the whole page", tell: true, why: "The flattery flood. Huge compliments before she knows Tilly at all. Real people warm up slower." },
            { id: "school", text: "I go to Brindle Park, right near Fernbrook, so we're basically neighbours", tell: true, why: "Knows facts, not her. Tilly never said she goes to Fernbrook. Facts with no friendship behind them mean research." },
            { id: "keeper", text: "my favourite character is the lighthouse keeper", why: "An ordinary thing to say to a fellow fan. It proves nothing either way." },
            { id: "bestie", text: "I feel like we're already best friends", tell: true, why: "Best friends too fast. On day one, that's a script. Real warmth takes time." },
          ],
          done: "Three whispers in one perfect message: the flattery flood, facts without a friendship, and best friends on day one. Now for her first week.",
        },
        {
          id: "week",
          app: "DM · THE FIRST WEEK",
          from: "moonlit_mara",
          ask: "Tap every whisper in Mara's messages from the first week.",
          tellLabel: "Whisper",
          fineLabel: "Ordinary",
          lines: [
            { id: "twins", text: "no way, you draw dragons too?? and you love Lantern Isle? we're basically twins", tell: true, why: "The perfect mirror. Everything Tilly loves, she loves too, straight away. A mirror only ever shows you yourself." },
            { id: "episode", text: "what did you think of the new Lantern Isle episode?", why: "An ordinary question between fans. It proves nothing either way." },
            { id: "mum", text: "don't tell your mum about me, she wouldn't get it", tell: true, why: "Secrecy. Keeping adults out quietly unplugs the people who would spot this." },
            { id: "data", text: "ugh, family stuff. my data runs out tomorrow and mum won't top it up", tell: true, why: "A crisis. A problem only Tilly can fix is how the script sets up the ask." },
            { id: "night", text: "night! talk tomorrow", why: "Just saying goodnight. There's nothing in it either way." },
          ],
        },
      ],
      solved:
        "Six whispers under perfect writing. The flattery flood, facts without a friendship, best friends on day one, the perfect mirror, a push for secrecy and a crisis. Whispers aren't proof, but they're a reason to check the writer.",
    },

    /* --------------------------------------------- stage 2: clue or proof */
    {
      kind: "sort",
      id: "proof",
      title: "Clue or proof",
      minutes: 5,
      instruction:
        "Tilly has noticed nine things about Mara. Sort each one. Does it prove nothing, is it a whisper worth checking, or was it checked at the source?",
      voice: "/audio/wren/m08-ext-s2.mp3",
      noun: "things",
      bins: [
        { id: "nothing", label: "Proves nothing", hint: "style or a claim, easy to fake" },
        { id: "whisper", label: "A whisper", hint: "a clue worth checking, not proof" },
        { id: "source", label: "Checked at the source", hint: "real proof, from off the chat" },
      ],
      items: [
        {
          id: "spelling",
          meta: "MARA'S MESSAGES",
          text: "Every message Mara sends is spelt perfectly.",
          bin: "nothing",
          why: "Perfect spelling proves nothing now. A machine writes perfectly, for free.",
          hint: "Look again. Could a machine do this every time, for free?",
        },
        {
          id: "mirror",
          meta: "THE FIRST WEEK",
          text: "Mara loves every single thing Tilly loves.",
          bin: "whisper",
          why: "The perfect mirror. It's a clue worth checking, but on its own it isn't proof.",
          hint: "Look again. Real friends can share a lot. Is this proof, or a clue?",
        },
        {
          id: "claim",
          meta: "MARA'S PROFILE",
          text: "Mara says she goes to Brindle Park.",
          bin: "nothing",
          why: "It's only a claim. Anyone can type the name of a school.",
          hint: "Look again. Has anyone checked this, or is it just something she typed?",
        },
        {
          id: "cousin",
          meta: "TILLY'S COUSIN SAM, AT BRINDLE PARK",
          text: "Sam says nobody at Brindle Park has that name.",
          bin: "source",
          why: "Checked in the real world, by a real person at the real school. That's proof the chat can't fake.",
          hint: "Look again. Did this come from the chat, or from somewhere real?",
        },
        {
          id: "fast",
          meta: "LAST WEEK",
          text: "Tilly mentioned a bad day. A long, kind reply came back in four seconds.",
          bin: "whisper",
          why: "Real feelings take time to type. A long reply in four seconds looks like a script. A whisper, not proof.",
          hint: "Look again. Speed is odd, but does it prove anything on its own?",
        },
        {
          id: "quiz",
          meta: "TILLY'S TEST",
          text: "Tilly quizzed Mara about Brindle Park. Every answer came back smooth and right.",
          bin: "nothing",
          why: "A machine answers anything, smoothly and instantly. A quiz only tests the made-up story.",
          hint: "Look again. Who wrote the answers, and could they make them up?",
        },
        {
          id: "dayone",
          meta: "DAY ONE",
          text: "Mara called Tilly her best friend on the very first day.",
          bin: "whisper",
          why: "Best friends too fast. It's a clue that something is scripted, but it can't prove it.",
          hint: "Look again. Odd, yes. But does it prove who is typing?",
        },
        {
          id: "mumcheck",
          meta: "TILLY'S MUM",
          text: "Tilly's mum looked at the profile with her. No mutual friends, and no real-world links anywhere.",
          bin: "source",
          why: "A real adult checked the real profile, and no real life shows up anywhere. That's the source, checked.",
          hint: "Look again. Who checked this, and where?",
        },
        {
          id: "bot",
          meta: "TILLY'S QUESTION",
          text: "Tilly asked if Mara was a bot. Mara said no, of course not.",
          bin: "nothing",
          why: "A fake just says no. Asking the writer can never check the writer.",
          hint: "Look again. Would a fake ever answer yes?",
        },
      ],
      solved:
        "Nine things, three piles. Four proved nothing, three were whispers worth checking, and only two were real proof, both checked away from the chat. Check the writer, not the writing.",
    },

    /* --------------------------------------------- stage 3: hold the line */
    {
      kind: "response",
      id: "line",
      title: "Hold the line",
      minutes: 6,
      instruction:
        "Last stage, Agent. Two weeks in, Mara has made her ask. Tilly has forwarded it to you, and she's tempted. Help her hold the line, one step at a time.",
      voice: "/audio/wren/m08-ext-s3.mp3",
      friend: "Tilly",
      forwarded: {
        fromName: "moonlit_mara",
        address: "pixelplay.com/u/moonlit_mara",
        body: "it's me again. I hate asking, but could you send me a gift card code? just a tiny one, I'll pay you back. and can we move to a private app? just us.",
      },
      friendSays: "Sam says nobody at Brindle Park has that name. But she's been so kind for two weeks. Maybe Sam just doesn't know her? Should I send a tiny one?",
      steps: [
        {
          id: "no",
          prompt: "Tilly wants to be kind. What's her first move?",
          options: [
            {
              text: "Send one small code, since it's only tiny",
              outcome: "The first code proves the script works. The next ask is bigger.",
              why: "Small is the point. There's no just once in a script.",
            },
            {
              text: "A kind, clear no, and no code",
              correct: true,
              outcome: "Tilly writes: sorry, I can't do that. No anger, no long reason, and no code.",
              why: "Right. Kind and clear. A short no gives the script nothing to work with.",
            },
            {
              text: "Ask her what the code is for first",
              outcome: "Mara has a sad answer ready, and asks again.",
              why: "Every question keeps the favour talk going. Say no, and stop there.",
            },
            {
              text: "Send a code for half as much",
              outcome: "Half is still a yes. The script has what it wanted.",
              why: "Any code is a yes. Hold the line with a kind, clear no.",
            },
          ],
          log: "A kind, clear no. No code sent.",
        },
        {
          id: "guilt",
          prompt: "Three seconds later, Mara replies: wow. after everything I've shared with you? What just happened?",
          options: [
            {
              text: "A real friend, really hurt by the no",
              outcome: "Tilly feels awful, and nearly says yes after all.",
              why: "Real hurt takes time to type. This came back in three seconds.",
            },
            {
              text: "Mara made a typing mistake, nothing more",
              outcome: "There's no mistake. Every word was aimed at Tilly's guilt.",
              why: "The words were chosen with care. Look at the feeling they push.",
            },
            {
              text: "Instant guilt, straight from a script",
              correct: true,
              outcome: "Tilly spots it. It's payback, the lever from SIREN's board, sent in three seconds.",
              why: "Right. The levers never change. Only the writer did.",
            },
            {
              text: "Proof that Mara is a real person",
              outcome: "Tilly nearly believes it, because it sounds so human.",
              why: "Sounding human proves nothing now. Machines write feelings perfectly.",
            },
          ],
          log: "The three-second guilt was a script.",
        },
        {
          id: "settle",
          prompt: "Tilly says: maybe Sam just doesn't know her. What settles who Mara is?",
          options: [
            {
              text: "What a real check found, off the chat",
              correct: true,
              outcome: "Tilly looks again. Sam found nobody at Brindle Park with that name, and her mum found no real life anywhere. The writer isn't real.",
              why: "Right. A machine can write a person. It can't be one.",
            },
            {
              text: "How warm and kind her messages are",
              outcome: "Warm writing is exactly what the machine is good at.",
              why: "Style takes seconds to fake. Check the writer, not the writing.",
            },
            {
              text: "Quizzing her again about Brindle Park, harder",
              outcome: "Every answer comes back smooth and right, again.",
              why: "Machines answer anything. A quiz only tests the made-up story.",
            },
            {
              text: "Asking Mara to promise she's real",
              outcome: "Mara promises, instantly and perfectly.",
              why: "A fake will promise anything. Asking the writer can't check the writer.",
            },
          ],
          log: "A real check settled it: Mara isn't real.",
        },
        {
          id: "private",
          prompt: "Mara wants to move to a private app, just the two of them. Why?",
          options: [
            {
              text: "It's cosier, with only the two of them",
              outcome: "Cosy is how it's dressed up. What it really does is take people out of the picture.",
              why: "Look at who it leaves out, not how it feels.",
            },
            {
              text: "Fewer people would see what she asks",
              correct: true,
              outcome: "Tilly sees it now. A private app means no friends and no adults watching.",
              why: "Right. Getting Tilly alone means nobody spots the next ask.",
            },
            {
              text: "The other app works better on her phone",
              outcome: "If that were all, she wouldn't need it to be just the two of them.",
              why: "The point is fewer people watching, not a better app.",
            },
            {
              text: "It's safer, because nobody else can read it",
              outcome: "Safer for Mara, not for Tilly.",
              why: "Nobody else reading is exactly the danger.",
            },
          ],
          log: "The private app was a way to get her alone.",
        },
        {
          id: "report",
          prompt: "Tilly has said no. What now?",
          options: [
            {
              text: "Message Mara: you're a bot, and I'm exposing you",
              outcome: "The account vanishes overnight, and comes back tomorrow with a new name. The evidence is gone.",
              why: "Accusing ends the evidence trail. Exit quietly, and report properly.",
            },
            {
              text: "Block her quietly and tell nobody",
              outcome: "Mara's gone for Tilly, but she's still chatting to other students.",
              why: "Blocking alone protects Tilly, but nobody else. Report it, with an adult.",
            },
            {
              text: "Keep chatting, so Mara isn't lonely",
              outcome: "Every kind reply powers the next ask.",
              why: "Kindness deserves a real person. There isn't one here.",
            },
            {
              text: "Tell her mum, and report the account together",
              correct: true,
              outcome: "Tilly and her mum report the account. It was running the same script on other students, and the report stops it.",
              why: "Right. An adult, and a proper report. That unplugs every chat the script was running.",
            },
          ],
          log: "Tilly and her mum reported the account.",
        },
      ],
      solved:
        "Tilly held the line. She said a kind, clear no and saw the guilt for what it was. She trusted the real check over the writing, skipped the private app and reported it with her mum. The pen pal never existed. Tilly's checks did.",
    },
  ],

  /* Shown in this order, never shuffled. The right one sits first, third,
   * fourth, second and first; content.test.ts keeps it varied. */
  reflection: [
    {
      q: "Every message Mara sent was spelt perfectly. Why did that prove nothing?",
      skill: "Perfect writing proves nothing",
      options: [
        { text: "Machines write perfectly, and for free", correct: true, reason: "Right. The old typo rule is out of date. Perfect spelling takes a machine no effort at all." },
        { text: "Good spellers are usually the ones scamming", reason: "Plenty of honest people spell well too. Spelling just doesn't tell you anything now." },
        { text: "Spelling only matters in school work", reason: "It matters, but it can't tell you who's typing." },
        { text: "She probably used a spell checker", reason: "Maybe, but that isn't the point. Perfect writing proves nothing either way." },
      ],
    },
    {
      q: "The perfect mirror and the four-second reply were both whispers. Why weren't they proof?",
      skill: "Whispers, not proof",
      options: [
        { text: "Whispers are always wrong about people", reason: "They're often right. They just can't settle it on their own." },
        { text: "Real friends never reply quickly", reason: "Real friends can be quick. That's why speed alone can't prove anything." },
        { text: "Clues fade as machines get better", correct: true, reason: "Right. Today's clue is tomorrow's fixed bug. Treat a whisper as a reason to check, then check the source." },
        { text: "Mara could have explained them if asked", reason: "Asking the writer can't check the writer. The check has to happen somewhere real." },
      ],
    },
    {
      q: "Tilly's quiz about Brindle Park got perfect answers. Why didn't that help?",
      skill: "Check the writer, not the writing",
      options: [
        { text: "The questions she asked were too easy", reason: "Harder questions would get smooth answers too." },
        { text: "Brindle Park isn't a real school", reason: "The school is real. Whether Mara is there is the question, and a quiz can't answer it." },
        { text: "She should have quizzed her about Lantern Isle", reason: "Any quiz gets smooth answers. The chat can't check itself." },
        { text: "A machine answers anything, smoothly", correct: true, reason: "Right. A quiz only tests the made-up story. A real check happens away from the chat." },
      ],
    },
    {
      q: "Why was moving to a private app, just the two of them, a warning sign?",
      skill: "Getting you alone",
      options: [
        { text: "Private apps are against the rules", reason: "Rules aren't the point. Who can see the chat is." },
        { text: "Fewer people can see what's being asked", correct: true, reason: "Right. No friends and no adults watching means nobody spots the next ask." },
        { text: "Private apps always cost money to download", reason: "Plenty don't. The danger is the people it leaves out." },
        { text: "It means she's about to stop messaging", reason: "The opposite. It means she's settling in for more." },
      ],
    },
    {
      q: "Why was telling her mum and reporting better than telling Mara she was a bot?",
      skill: "Hold the line",
      options: [
        { text: "Accusing her ends the evidence trail", correct: true, reason: "Right. The account vanishes and comes back with a new name. A quiet exit and a proper report stop the script for everyone." },
        { text: "Mara would feel upset if called a bot", reason: "Mara's feelings were never real. The problem is what an accusation throws away." },
        { text: "Bots can't read accusations", reason: "They can read them fine, and the account just disappears." },
        { text: "Her mum would be cross otherwise", reason: "Nobody is in trouble here. Reporting matters because it stops the script." },
      ],
    },
  ],

  debrief: {
    proved: [
      "You found six whispers under perfect writing, across Mara's first message and her first week.",
      "You sorted nine things into proves nothing, whispers and real proof, and only checks away from the chat counted as proof.",
      "You helped Tilly hold the line: a kind, clear no, guilt spotted, the real check trusted, and a proper report.",
    ],
    text: "That's the ghost written out, Agent. You read the whispers, sorted clue from proof, and helped Tilly trust the check over the writing. GHOSTWRITER can write a person, but never be one. Extension done.",
    voice: "/audio/wren/m08-ext-debrief.mp3",
  },
};
