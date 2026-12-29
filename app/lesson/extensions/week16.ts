import type { HeroesExtension } from "./types";

/**
 * Week 16 Power-Up: The Raccoon's Paint Shop.
 *
 * The optional extension for Week 16 (QR Codes and Links: Don't Take the
 * Bait), about 10-15 minutes. Same world (the Doorway Maze), cast and look as
 * the week; only existing art and engines; every word new. A step harder than
 * the week: doors borrow names that sit next to ones you trust, a neat code
 * still gets the thumb test, and one door in the last challenge really is
 * fine to open.
 *
 *   Opener      the Raccoon opens a new paint shop (threat scene)
 *   Spot it     popupPanic (request skin, Week 16's own engine): five doors,
 *               each claiming a sender; does it have a key on your keyring?
 *   Build it    passcodeForge (stones skin): a code on a park poster, the door
 *               checker's choice at each of four steps
 *   Use it      replyCards (doors skin): four door moments, each its own power
 *   Reflection  five "why" questions, one per power (QuickCheck, reason shown
 *               and spoken for every option, wrong = teach then try again)
 *   Finish      what you powered up; on to Week 17 or back to the map
 *
 * Fact table (every later line is written from this, standard rule 1):
 *   Keyring (as in the week, shown on the board and spoken): Mum, your
 *   school, your swim club, your friend Zak.
 *   Spot it doors: Zak, a drawing of a rocket (key). Zak's cousin Kit, a game
 *     Zak "said you'd love" (no key: a borrowed name). Your school's new prize
 *     partner, a tablet for every pupil (no key: standing next to a name).
 *     Mum, the shopping list, add the bread (key, a boring sign). A prize
 *     team, you have won a giant teddy (no key).
 *   Build it (a poster at the park, a code, the sign "scan to win a
 *     scooter!"): the sign tells you nothing yet; press a corner before you
 *     scan; the corner stays flat, and nobody can read a code; Mum is busy and
 *     a little voice says just scan it, so wait for a grown-up.
 *   Use it: the cafe menu code looks flat and neat (press a corner); a link
 *     from your swim club whose plate is the club's usual address, nothing
 *     rushing (read the plate, then open it); a link with a huge sign, you won
 *     a pony, and a plate you have never seen (keep it shut); a code on a lamp
 *     post, no words, a little voice says just scan it (barrier out, get a
 *     grown-up).
 *
 * The word for a code stuck over a real one is always "stuck-on code" here:
 * the singular of the usual word is on the content test's list of reward
 * words, and this Power-Up never counts.
 *
 * Every spoken string lives in this file: the recorder
 * (scripts/elevenlabs-generate-narration.mjs) reads it, so a line left to a
 * component default would play as silence. Never put a comment inside a
 * `lines: [...]` array: the recorder reads it aloud.
 */
export const WEEK_16_EXTENSION: HeroesExtension = {
  week: 16,
  title: "Week 16 Power-Up: The Raccoon's Paint Shop",
  shortTitle: "Week 16 Power-Up",
  minutes: 12,
  powers: [
    { icon: "🚪", label: "Sign Reader", line: "The sign is paint. The plate is the fact." },
    { icon: "🔑", label: "Keyring Keeper", line: "A door has to prove it is yours." },
    { icon: "🏷️", label: "Peel Tester", line: "Press a corner. Never just stare." },
    { icon: "🌀", label: "Pane Reader", line: "Nobody can read a code. Say so." },
    { icon: "✋", label: "Barrier Wheeler", line: "Cannot tell? Barrier out, grown-up over." },
  ],

  // Spoken on the Week 16 finish screen, over the two big buttons.
  offer: {
    blurb: "A bonus round against the Raccoon's new paint shop.",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, Week 16 is done!",
        "[warmly] Now you get to choose.",
        "You can go straight on to Week 17.",
        "Or you can power up what you learnt, in a bonus round with the Raccoon.",
        "Tap the one you want.",
      ],
    },
  },

  opener: {
    type: "threat",
    title: "The Raccoon's Paint Shop",
    raccoonLine: "My paint shop is OPEN! Prettier signs, flatter codes, and doors that borrow names you trust. Heh heh!",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, the Raccoon has opened a brand new paint shop!",
        "His signs are prettier, his codes lie flatter, and his doors borrow names you trust.",
        "So we are going to power up all five of your door checker powers.",
        "First, you will check whose door each one really is.",
        "Then you will build the door checker's steps, for a code at the park.",
        "And then you will pick the right door in some tricky moments.",
        "[warmly] This is a bonus, so nothing is lost if you get one wrong.",
        "Ready? Let's walk the maze.",
      ],
    },
  },

  challenges: [
    {
      label: "Spot it",
      screen: {
        type: "popupPanic",
        skin: "request",
        introTitle: "Whose Door Is It?",
        introSubtitle: "Doors are coming down the corridor. Check each sender against your keyring. Borrowed names do not count.",
        introIcon: "🔑",
        threat: {
          raccoonLine: "My doors borrow names you KNOW. Your school's partner, your friend's cousin. So friendly, heh heh!",
        },
        headerLabel: "🔑 Whose Door Is It?",
        boardPrompt: "Your keyring: Mum, your school, your swim club, your friend Zak. Has this door got a key?",
        cardBadge: "A DOOR",
        counterLabel: "DOOR",
        fineIcon: "🔑",
        flagIcon: "🚫",
        fineLabel: "It has a key",
        flagLabel: "No key for it",
        fineToast: "KEY FITS!",
        flagToast: "NO KEY!",
        wrongTitle: "Check your keyring again",
        wrongTip: "Only the exact name on your keyring has a key. A borrowed name gets none.",
        completeTitle: "Every door checked!",
        completeLine: "Two doors had a key. Three borrowed names got none.",
        popups: [
          {
            id: "w16x-zak",
            from: "Zak",
            icon: "🚪",
            title: "sends a drawing",
            body: "Zak has sent the drawing of a rocket he did at school today.",
            isRedFlag: false,
            whyTrick: "Zak is on your keyring, so this door has a key. A plain door from a friend you know is fine.",
          },
          {
            id: "w16x-cousin",
            from: "Zak's cousin Kit",
            icon: "🚪",
            title: "sends a game",
            body: "Zak's cousin Kit says Zak told him you would love this game. Tap to play!",
            isRedFlag: true,
            whyTrick: "Zak is on your ring, but Zak's cousin is not. Borrowing a name you trust does not give a door a key.",
          },
          {
            id: "w16x-partner",
            from: "Your school's prize partner",
            icon: "🚪",
            title: "sends a prize",
            body: "Your school's new prize partner says there is a tablet for every pupil. Open this door to get yours.",
            isRedFlag: true,
            whyTrick: "Your school is on the ring, but its prize partner is not. A door standing next to a name you trust has no key.",
          },
          {
            id: "w16x-mum",
            from: "Mum",
            icon: "🚪",
            title: "sends the shopping list",
            body: "Mum has sent the shopping list for later. Can you add the bread?",
            isRedFlag: false,
            whyTrick: "Mum is on your ring, so this door has a key. A boring sign does not make a door bad.",
          },
          {
            id: "w16x-teddy",
            from: "A prize team",
            icon: "🚪",
            title: "sends a teddy",
            body: "A prize team says you have won a giant teddy. Open this door right now!",
            isRedFlag: true,
            whyTrick: "Nobody on your ring is a prize team, so there is no key. A lovely sign does not change that.",
          },
        ],
        hints: {
          tier1: "Read who the door says it is from. Is that exact name on your keyring?",
          tier2: "Zak's cousin is not Zak, and a school's partner is not your school. Only the exact name has a key.",
          tier3: "Mum and Zak are on your ring, so their doors have a key. The others do not, however nice the sign.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Doors are coming down the corridor, one at a time.",
            "Each one says who it is from. Your keyring is Mum, your school, your swim club and your friend Zak.",
            "Read who the door is from, and check your ring for that exact name.",
            "[warmly] Then tap the button that says what it is. The buttons swap sides, so read them first.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Read who it is from, then check your keyring."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Every door checked!",
            "Zak's cousin and your school's partner borrowed names, and borrowed names get no key.",
            "[warmly] And Mum's shopping list opened, even with the most boring sign of all.",
          ],
        },
      },
    },
    {
      label: "Build it",
      screen: {
        type: "passcodeForge",
        skin: "stones",
        promptIcon: "🌀",
        builtLabel: "Your steps",
        threat: {
          raccoonLine: "Scan to win a scooter! Quick, quick, before it's gone! Nobody reads a code anyway, heh heh!",
        },
        introTitle: "The Door Checker's Steps",
        introSubtitle: "A poster at the park has a code on it. Pick the door checker's choice at every step.",
        introIcon: "🌀",
        meterLabel: "CHECKER STEPS",
        meterCountLabel: "DONE",
        meterDoneLabel: "DOOR CHECKED!",
        strikeToast: "SMART STEP!",
        wrongTitle: "That step lets the paint win",
        completeTitle: "The park code is checked!",
        completeLine: "Sign ignored, corner pressed, a frosted pane, a barrier out.",
        rounds: [
          {
            id: "w16x-sign",
            prompt: "What the sign tells you",
            readAloud: "The first step. The poster's sign says: scan to win a scooter! What does that tell you?",
            options: [
              { digits: "A scooter is waiting", tell: "It says so", isStrong: false, explanation: "That is only what the sign promises. Whoever made the door painted those words." },
              { digits: "Nothing yet. It's paint", tell: "Anyone can paint it", isStrong: true, explanation: "", why: "The sign was painted by whoever made the door. It tells you nothing about where it goes." },
              { digits: "It's real, it looks smart", tell: "Neat letters", isStrong: false, explanation: "Neat letters are the easiest bit to paint. A smart sign proves nothing at all." },
            ],
          },
          {
            id: "w16x-peel",
            prompt: "Before you scan",
            readAloud: "The next step. Before you even think about scanning, what do you do?",
            options: [
              { digits: "Stare at it closely", tell: "Look for bubbles", isStrong: false, explanation: "A good stuck-on code lies flat, so staring will not catch it. Press a corner instead." },
              { digits: "Press a corner", tell: "Does it lift?", isStrong: true, explanation: "", why: "Printed ink cannot lift, but a stuck-on code always can. Your thumb finds out." },
              { digits: "Scan it quickly", tell: "Before it goes", isStrong: false, explanation: "Quick is the Raccoon's favourite word. Press a corner first, and see if it lifts." },
            ],
          },
          {
            id: "w16x-pane",
            prompt: "Reading the code",
            readAloud: "The next step. The corner stays flat. Can you read where the code goes?",
            options: [
              { digits: "Yes, if I look hard", tell: "Squint at it", isStrong: false, explanation: "A code is a pattern for a machine. Looking hard will never turn it into words." },
              { digits: "The sign says where", tell: "It says scooter", isStrong: false, explanation: "The sign is paint, remember. It still has not told you where the door goes." },
              { digits: "Nobody can read it", tell: "Frosted glass", isStrong: true, explanation: "", why: "A code is frosted glass. Nobody can read it, so the honest answer is: I cannot read this one." },
            ],
          },
          {
            id: "w16x-barrier",
            prompt: "What you do next",
            readAloud: "The last step. Mum is busy, and a little voice says: just scan it and find out. What do you do?",
            options: [
              { digits: "Wait for a grown-up", tell: "Barrier out", isStrong: true, explanation: "", why: "That little voice is the barrier's cue. A door that waits cannot do a thing." },
              { digits: "Scan it, then tell Mum", tell: "Tell her after", isStrong: false, explanation: "After is too late, because the door is open by then. Wait, and get Mum to look with you." },
              { digits: "Ask a friend to scan it", tell: "Then it's not me", isStrong: false, explanation: "A friend cannot read a code either. Barrier out, and wait for a grown-up." },
            ],
          },
        ],
        hints: {
          tier1: "Pick the choice that never takes the sign's word for it.",
          tier2: "Ignore the sign, press a corner, nobody can read a code, and wait for a grown-up.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "A poster at the park has a code on it, with a very exciting sign.",
            "Check it like a door checker, one step at a time.",
            "Read all three choices, then tap the door checker's step.",
            "[warmly] Watch out for the quick choices. Quick is the Raccoon's favourite word.",
          ],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] The park code is checked, the door checker's way!",
            "You ignored the sign, and you pressed a corner instead of staring.",
            "[warmly] Nobody can read a code, so you waited for a grown-up. The door waited too.",
          ],
        },
      },
    },
    {
      label: "Use it",
      screen: {
        type: "replyCards",
        skin: "doors",
        threat: {
          raccoonLine: "A neat menu, a pony, a lamp post code. Which door will you walk through, heh heh?",
        },
        introTitle: "The Door Moments",
        introSubtitle: "Four tricky door moments. Each one needs its own power. Tap the door a hero would pick.",
        introIcon: "🚪",
        pickLabel: "Which door does a hero pick?",
        roundNoun: "Moment",
        correctToast: "RIGHT DOOR!",
        wrongTitle: "Hmm, that is not the right door",
        completeTitle: "Every door moment answered!",
        completeLine: "A corner pressed, a clear pane read, a pony ignored, a barrier out.",
        scoreNoun: "right doors",
        rounds: [
          {
            id: "w16x-menu",
            from: "The cafe menu",
            fromIcon: "🏷️",
            message: "The cafe menu has a code for the puddings. It looks perfectly flat and neat.",
            readAloud: "The cafe menu has a code for the puddings. It looks perfectly flat and neat.",
            replies: [
              { text: "It's neat, so it's real", isSafe: false, explanation: "Neat proves nothing. A good stuck-on code is flat and tidy too, so press a corner." },
              { text: "Press a corner first", isSafe: true, why: "Neat proves nothing, so your thumb tests it. If the corner lifts, it was stuck on top.", explanation: "Neat proves nothing, so your thumb tests it. If the corner lifts, it was stuck on top." },
              { text: "Look at it for longer", isSafe: false, explanation: "Looking longer is still looking. The test is your thumb, so press a corner." },
            ],
          },
          {
            id: "w16x-club",
            from: "Your swim club",
            fromIcon: "🔍",
            message: "A link from your swim club. The plate shows the club's usual address, and nothing is rushing you.",
            readAloud: "A link from your swim club. You can read the plate, and it shows the club's usual address. Nothing is rushing you.",
            replies: [
              { text: "Barrier out, never open links", isSafe: false, explanation: "The barrier is for doors you cannot tell about. You can read this one, and it is your club." },
              { text: "Read the plate, then open it", isSafe: true, why: "Clear glass, and you can read it. Your club is on your ring, so this door is fine.", explanation: "Clear glass, and you can read it. Your club is on your ring, so this door is fine." },
              { text: "Open it, because the sign looks nice", isSafe: false, explanation: "The sign is paint, even on a good door. It is the plate that makes this one fine." },
            ],
          },
          {
            id: "w16x-pony",
            from: "A link",
            fromIcon: "🎁",
            message: "A link with a huge sign: YOU WON A PONY! The plate shows a name you have never seen.",
            readAloud: "A link with a huge sign: you won a pony! The plate shows a name you have never seen.",
            replies: [
              { text: "Open it, I love ponies!", isSafe: false, explanation: "The pony is only paint. The plate is a stranger, so this door stays shut." },
              { text: "Read the sign once more", isSafe: false, explanation: "Reading the sign again only reads the paint again. The plate is the fact, and it is a stranger." },
              { text: "Keep it shut", isSafe: true, why: "The sign is paint and the plate is the fact. A plate you have never seen means shut.", explanation: "The sign is paint and the plate is the fact. A plate you have never seen means shut." },
            ],
          },
          {
            id: "w16x-lamp",
            from: "A lamp post",
            fromIcon: "✋",
            message: "A code on a lamp post. No words, nobody you know. A little voice says: just scan it and see!",
            readAloud: "A code on a lamp post. No words, and nobody you know. A little voice says: just scan it and see!",
            replies: [
              { text: "Barrier out, get a grown-up", isSafe: true, why: "You cannot tell, and that little voice is the barrier's cue. A door that waits does nothing.", explanation: "You cannot tell, and that little voice is the barrier's cue. A door that waits does nothing." },
              { text: "Scan it once, just to see what it is", isSafe: false, explanation: "Once is all a door needs. There is no peeking without walking through, so barrier out." },
              { text: "Walk off and tell nobody about it", isSafe: false, explanation: "Walking off is safe, but a grown-up should know. Then they can keep others safe too." },
            ],
          },
        ],
        hints: {
          tier1: "Ask which power this moment needs: the thumb, the plate, or the barrier?",
          tier2: "Press the neat corner, open your club's clear link, keep the pony shut, and barrier out for the lamp post.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Now some tricky door moments pop up, one at a time.",
            "Each one needs a different door checker power.",
            "Listen to the moment, then tap the door a hero would pick.",
            "[warmly] Watch out. One of these doors really is fine to open.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Read the moment, then tap the right door."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Every door moment got the right power!",
            "You pressed the cafe corner, and you read your club's clear pane.",
            "[warmly] The pony sign fooled nobody, and the lamp post code got a barrier.",
          ],
        },
      },
    },
  ],

  reflectionIntro: {
    type: "info",
    title: "Power Check",
    content: "Five quick questions, one for each power. Every answer tells you why, so you learn either way.",
    bullets: ["Sign Reader", "Keyring Keeper", "Peel Tester", "Pane Reader", "Barrier Wheeler"],
    bulletIcons: ["🚪", "🔑", "🏷️", "🌀", "✋"],
    emblem: "⚡",
    narration: {
      speaker: "adam",
      lines: [
        "Last part. Five quick questions, one for each power.",
        "After every answer, I will tell you why.",
        "[warmly] If you pick a wrong one, that is fine. You can try again.",
        "Let's start with the very first power.",
      ],
    },
  },

  reflection: [
    {
      type: "quickCheck",
      mode: "recall",
      power: "Sign Reader",
      prompt: "A door's sign says something lovely. Why read the plate anyway?",
      choices: [
        { text: "Plates are easier to read", isCorrect: false, why: "Easy or not, that is not the reason. Think about who painted the sign." },
        { text: "The sign is only paint", isCorrect: true, why: "Whoever made the door painted the sign. Only the plate says where it really goes." },
        { text: "Lovely signs are always tricks", isCorrect: false, why: "Some lovely signs are on real doors. Think about who painted the sign." },
        { text: "Plates are shinier than signs", isCorrect: false, why: "Shiny is not the point. Think about who painted the sign." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Keyring Keeper",
      prompt: "A door says it is from Zak's cousin. Why does it get no key?",
      choices: [
        { text: "Cousins never send links", isCorrect: false, why: "Cousins can send links. Think about whose names are on your ring." },
        { text: "Zak would be cross about it", isCorrect: false, why: "Zak might not mind at all. Think about whose names are on your ring." },
        { text: "The link is far too long", isCorrect: false, why: "Long or short, that is not the point. Think about whose names are on your ring." },
        { text: "Only Zak is on your ring", isCorrect: true, why: "A borrowed name is not the name itself. Zak has a key, and his cousin does not." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Peel Tester",
      prompt: "A code on a menu looks flat and neat. Why press a corner?",
      choices: [
        { text: "Stuck-on codes look neat too", isCorrect: true, why: "A good stuck-on code lies flat and tidy. Only your thumb can tell, so press a corner." },
        { text: "Pressing makes the code work", isCorrect: false, why: "Pressing does not switch anything on. Think about what a stuck-on code looks like." },
        { text: "Menus are always sticky", isCorrect: false, why: "Sticky or not, that is not the reason. Think about what a stuck-on code looks like." },
        { text: "Corners hide the puddings", isCorrect: false, why: "There is nothing under a printed corner. Think about what a stuck-on code looks like." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Pane Reader",
      prompt: "Why does a code always get a grown-up to look with you?",
      choices: [
        { text: "Grown-ups scan much faster", isCorrect: false, why: "Speed is not the point. Think about who can read a code." },
        { text: "Codes are only for grown-ups", isCorrect: false, why: "Codes are for anyone. Think about who can read a code." },
        { text: "Nobody can read a code", isCorrect: true, why: "A code is frosted glass, a pattern for a machine. Saying I cannot read this one is the skill." },
        { text: "Codes break if you scan them", isCorrect: false, why: "Scanning does not break a code. Think about who can read a code." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Barrier Wheeler",
      prompt: "You cannot tell about a door. Why wheel the barrier out?",
      choices: [
        { text: "Doors close by themselves", isCorrect: false, why: "Doors stay just where they are. Think about what a waiting door can do." },
        { text: "A waiting door does nothing", isCorrect: true, why: "Nothing bad happens while a door waits. A grown-up can come and look with you." },
        { text: "So you never open any door again", isCorrect: false, why: "You can open doors you can tell about. Think about what a waiting door can do." },
        { text: "Barriers make a nice noise", isCorrect: false, why: "The noise is not the point. Think about what a waiting door can do." },
      ],
    },
  ],

  finish: {
    title: "Paint shop out-smarted!",
    line: "Every one of your five door checker powers is stronger now.",
    narration: {
      speaker: "adam",
      lines: [
        "[excited] Cyber Hero, you out-smarted the Raccoon's new paint shop!",
        "You checked whose door it was. You built the door checker's steps. You picked the right doors.",
        "[warmly] All five of your powers are stronger now.",
        "Go on to Week 17, or head back to your map.",
      ],
    },
  },
};
