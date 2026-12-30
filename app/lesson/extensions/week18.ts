import type { HeroesExtension } from "./types";

/**
 * Week 18 Power-Up: The Raccoon's Screen Hop.
 *
 * The optional extension for Week 18 (Sharing Devices: Lock Before You
 * Leave), about 10-15 minutes. Same world, cast and look as the week; only
 * existing art and engines; every word new. A step harder than the week: a
 * tidy looking screen can hide one open row, the leaving path has a stone
 * that looks helpful but is not, and your own phone with no lock gets a lock
 * before it gets a saved password.
 *
 * The story: the Raccoon hops from screen to screen, looking for one that
 * somebody forgot to shut.
 *
 *   Opener      the Raccoon's screen hop (threat scene)
 *   Spot it     clueStamper (photo skin): four snapshots of shared screens
 *               just after somebody walked away, four rows each (anything left
 *               open, still logged in, is it locked, password saved). One clean
 *               leave (the school computer), three with open rows
 *   Build it    passcodeForge (stones skin): the leaving path on the family
 *               tablet, four stones (close, log out, lock, look back)
 *   Use it      replyCards: four moments, each its own visitor power (Elsie's
 *               tablet balloon, your own phone with no lock yet, Dad's email
 *               open on the family tablet, the look back at the library)
 *   Reflection  five "why" questions, one per power (QuickCheck, reason shown
 *               and spoken for every option, wrong = teach then try again)
 *   Finish      what you powered up; on to Week 19 or back to the map
 *
 * Week 18 itself uses hookSort, logOutFlick, buttonHunt, whoseIsIt,
 * replyCards (balloons skin) and stepOrder. Only replyCards is a Power-Up
 * engine, so it is the Use it here (on its plain skin, since these moments
 * are not all balloons); the other two are the closest existing ones (check
 * a set of rows; walk a path of stones), and every visible word on all three
 * comes from this file.
 *
 * WARMTH NOTE, as in the week: the whose-is-this moment (Dad's email) is a
 * plain fact, never a dare, and no Raccoon line is tied to it.
 *
 * Fact table (every later line is written from this, standard rule 1):
 *   Spot it: Kitchen tablet, Owen used it for homework then went out to play:
 *     homework still open (open), logged out, locked, never saved. School
 *     computer, Ivy finished her story and logged off for the day: nothing
 *     left open, logged out, locked, she said no (clean leave). Living room
 *     console, Zac paused his game and ran off for tea: game paused, not
 *     closed (open); still signed in as Zac (open); no lock at all (open);
 *     no password asked. Gran's phone, you borrowed it for one photo and
 *     logged in to send it: nothing left open, logged out, Gran's lock is on,
 *     yes, password saved (open).
 *   Build it: you finished your drawing on the family tablet. First: Close
 *     what I opened (right); Lock it straight away; Leave it for the next one.
 *     Next: Turn the sound down; Log out of my account (right); Save my
 *     password for later. Then: Make the screen dimmer; Turn it face down;
 *     Lock the screen (right). Last: Look back and check (right); Tell
 *     everyone I locked it; No, I'm all done now.
 *   Use it: Elsie's tablet at her house asks "Save your password on this
 *     tablet?"; your own phone, no lock yet, asks "Save your password on this
 *     phone?"; the family tablet shows "Dad's work email is open on the
 *     screen."; Rosie says "Come on, we're late! You locked it already." after
 *     you logged out of the library computer and locked it.
 *
 * Every spoken string lives in this file: the recorder
 * (scripts/elevenlabs-generate-narration.mjs) reads it, so a line left to a
 * component default would play as silence. Never put a comment inside a
 * `lines: [...]` array: the recorder reads it aloud.
 */
export const WEEK_18_EXTENSION: HeroesExtension = {
  week: 18,
  title: "Week 18 Power-Up: The Raccoon's Screen Hop",
  shortTitle: "Week 18 Power-Up",
  minutes: 12,
  powers: [
    { icon: "📱", label: "Screen Spotter", line: "Nearly every screen is shared. You are a visitor." },
    { icon: "🔒", label: "Clean Leaver", line: "Close, log out, lock, then look back." },
    { icon: "🚪", label: "Door Fitter", line: "Any lock beats no lock. It lives in Settings." },
    { icon: "👪", label: "Lid Putter-Downer", line: "Whose is this? Ask before anything else." },
    { icon: "🎈", label: "Balloon Popper", line: "Borrowed screen, no thank you. Every time." },
  ],

  // Spoken on the Week 18 finish screen, over the two big buttons.
  offer: {
    blurb: "A bonus round against the Raccoon's screen hop.",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, Week 18 is done!",
        "[warmly] Now you get to choose.",
        "You can go straight on to Week 19.",
        "Or you can power up what you learnt, in a bonus round with the Raccoon.",
        "Tap the one you want.",
      ],
    },
  },

  opener: {
    type: "threat",
    title: "The Raccoon's Screen Hop",
    raccoonLine: "I'm BACK! I hop from screen to screen, looking for one somebody forgot to shut. Heh heh!",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, the Raccoon is hopping from screen to screen!",
        "He is looking for one that somebody forgot to shut.",
        "So we are going to power up all five of your visitor powers.",
        "First, you will look back at some shared screens, and spot what was left open.",
        "Then you will walk the leaving path, one move at a time.",
        "And then you will pick the hero move for some tricky moments.",
        "[warmly] This is a bonus, so nothing is lost if you get one wrong.",
        "Ready? Let's shut every screen before he hops on.",
      ],
    },
  },

  challenges: [
    {
      label: "Spot it",
      screen: {
        type: "clueStamper",
        skin: "photo",
        rowLabels: {
          when: "Anything left open?",
          who: "Still logged in?",
          how: "Is it locked?",
          what: "Password saved?",
        },
        // The photo skin's own icons (family, pin, globe, thumbs-up) are for
        // Week 8's photo questions; these four fit a screen left behind.
        rowIcons: { when: "🚪", who: "👤", how: "🔒", what: "🔑" },
        boardPrompt: "Read all four · tap a row left open to stamp it · tap again to lift it · then finish the check",
        caughtLabel: { one: "screen left open", many: "screens left open" },
        threat: {
          raccoonLine: "Four screens, four quick goodbyes. Somebody ALWAYS leaves one little thing open. Heh heh!",
        },
        introTitle: "The Look Back",
        introSubtitle: "Four snapshots of shared screens, just after somebody walked away. Stamp every row left open.",
        introIcon: "👀",
        stampLabel: "LEFT OPEN!",
        closeLabel: "FINISH CHECK",
        realSeal: "ALL SHUT",
        fakeSeal: "SHUT IT",
        realToast: "ALL SHUT: WELL LEFT!",
        fakeToast: "LEFT OPEN: SHUT IT!",
        wrongTitle: "Look back at your stamps!",
        completeTitle: "Every screen looked back at!",
        completeLine: "Open rows found, and one clean leave.",
        cases: [
          {
            id: "w18x-kitchen",
            handle: "Kitchen tablet",
            avatar: "📱",
            pitch: "Owen used it for homework, then went out to play.",
            readAloud: "Kitchen tablet: Owen used it for homework, then went out to play. Anything left open? Homework, still open. Still logged in? Logged out. Is it locked? Locked. Password saved? No, never saved.",
            clues: [
              { id: "when", evidence: "Homework, still open", isRedFlag: true, teach: "Look at what is left open. Owen's homework is still up, so the next person sees it. That row is open." },
              { id: "who", evidence: "Logged out", isRedFlag: false, teach: "Owen logged out, so the tablet is not wearing his name. That row checks out, so lift the stamp." },
              { id: "how", evidence: "Locked", isRedFlag: false, teach: "The tablet is locked, so its front door is shut. That row checks out, so lift the stamp." },
              { id: "what", evidence: "No, never saved", isRedFlag: false, teach: "No password was saved on it. That row checks out, so lift the stamp." },
            ],
            rightWhy: "Logged out and locked, but the homework was still open behind the door. Close everything first.",
          },
          {
            id: "w18x-school",
            handle: "School computer",
            avatar: "💻",
            pitch: "Ivy finished her story and logged off for the day.",
            readAloud: "School computer: Ivy finished her story and logged off for the day. Anything left open? Nothing left open. Still logged in? Logged out. Is it locked? Locked. Password saved? No, she said no.",
            clues: [
              { id: "when", evidence: "Nothing left open", isRedFlag: false, teach: "Ivy closed everything she opened. That row checks out, so lift the stamp." },
              { id: "who", evidence: "Logged out", isRedFlag: false, teach: "Ivy logged out, so nobody can carry on as her. That row checks out, so lift the stamp." },
              { id: "how", evidence: "Locked", isRedFlag: false, teach: "The computer is locked behind her. That row checks out, so lift the stamp." },
              { id: "what", evidence: "No, she said no", isRedFlag: false, teach: "Ivy told the balloon no thank you. That row checks out, so lift the stamp." },
            ],
            rightWhy: "Everything closed, logged out, locked, and the balloon got a no. That is a clean leave.",
          },
          {
            id: "w18x-console",
            handle: "Living room console",
            avatar: "🎮",
            pitch: "Zac paused his game and ran off for tea.",
            readAloud: "Living room console: Zac paused his game and ran off for tea. Anything left open? Game paused, not closed. Still logged in? Still signed in as Zac. Is it locked? No lock at all. Password saved? No password asked.",
            clues: [
              { id: "when", evidence: "Game paused, not closed", isRedFlag: true, teach: "Look at what is left open. A paused game is still open for anyone on the sofa. That row is open." },
              { id: "who", evidence: "Still signed in as Zac", isRedFlag: true, teach: "Look at who is logged in. It still says Zac, so anyone can play as him. That row is open." },
              { id: "how", evidence: "No lock at all", isRedFlag: true, teach: "Look at the lock row. No lock means the front door is standing open. That row is open." },
              { id: "what", evidence: "No password asked", isRedFlag: false, teach: "Nothing asked to save a password here. That row checks out, so lift the stamp." },
            ],
            rightWhy: "Open three ways: the game, Zac's name and no lock at all. Anybody on that sofa can be Zac.",
          },
          {
            id: "w18x-gran",
            handle: "Gran's phone",
            avatar: "📲",
            pitch: "You borrowed it for one photo, and logged in to send it.",
            readAloud: "Gran's phone: you borrowed it for one photo, and logged in to send it. Anything left open? Nothing left open. Still logged in? Logged out. Is it locked? Gran's lock is on. Password saved? Yes, password saved.",
            clues: [
              { id: "when", evidence: "Nothing left open", isRedFlag: false, teach: "You closed what you opened. That row checks out, so lift the stamp." },
              { id: "who", evidence: "Logged out", isRedFlag: false, teach: "You logged out of Gran's phone. That row checks out, so lift the stamp." },
              { id: "how", evidence: "Gran's lock is on", isRedFlag: false, teach: "Gran's lock is on, so the door is shut. That row checks out, so lift the stamp." },
              { id: "what", evidence: "Yes, password saved", isRedFlag: true, teach: "Look at the password row. A saved password lets anyone with Gran's phone be you. That row is open." },
            ],
            rightWhy: "Closed, logged out and locked, but the balloon got a yes. Your password went home in Gran's pocket.",
          },
        ],
        hints: {
          tier1: "Something still open, a name still signed in, no lock, or a saved password. Each one is a row left open.",
          tier2: "Owen left homework open. Zac's console is open three ways. Gran's phone kept a password. Ivy's is all shut.",
          tier3: "Let me help. I fixed that one row for you. Now finish the check.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Here are four snapshots of shared screens, just after somebody walked away.",
            "Each one has four rows to read. Stamp every row that was left open.",
            "Then tap finish check.",
            "[warmly] Read to the very end. One open row can hide on a tidy screen.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Read all four rows, stamp the ones left open, then finish the check."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Every screen looked back at!",
            "You found Owen's homework, Zac's open console, and the password on Gran's phone.",
            "[warmly] And you spotted the one screen left all shut, on the school computer.",
          ],
        },
      },
    },
    {
      label: "Build it",
      screen: {
        type: "passcodeForge",
        skin: "stones",
        promptIcon: "🔒",
        builtLabel: "Your path",
        threat: {
          raccoonLine: "Close it? Lock it? Pfft. Heroes just put it down and run. Heh heh!",
        },
        introTitle: "The Leaving Path",
        introSubtitle: "You finished your drawing on the family tablet. Four stones lead out. Leave it like a good visitor.",
        introIcon: "🔒",
        meterLabel: "LEAVING PATH",
        meterCountLabel: "MOVES",
        meterDoneLabel: "LEFT WELL!",
        strikeToast: "GOOD MOVE!",
        wrongTitle: "That stone wobbles!",
        completeTitle: "You left it like a visitor!",
        completeLine: "Closed, logged out, locked, and one look back.",
        rounds: [
          {
            id: "w18x-close",
            prompt: "The first move",
            readAloud: "The first stone. You have finished your drawing. What is your first move?",
            options: [
              { digits: "Close what I opened", tell: "Tidy up", isStrong: true, explanation: "", why: "Close everything you opened first, so nothing of yours is left lying about." },
              { digits: "Lock it straight away", tell: "Lock first", isStrong: false, explanation: "Locking first leaves your drawing open behind the door. Close what you opened first." },
              { digits: "Leave it for the next one", tell: "Just go", isStrong: false, explanation: "The next person would find everything still open. A good visitor tidies up first." },
            ],
          },
          {
            id: "w18x-logout",
            prompt: "The next move",
            readAloud: "The next stone. Everything is closed. What comes next?",
            options: [
              { digits: "Turn the sound down", tell: "Make it quiet", isStrong: false, explanation: "Quiet is nice, but your name is still on it. Log out next." },
              { digits: "Log out of my account", tell: "Take my name off", isStrong: true, explanation: "", why: "Logging out takes your name off the tablet, so nobody can carry on as you." },
              { digits: "Save my password for later", tell: "Make it quicker", isStrong: false, explanation: "Saving it would let the next person be you. Log out instead." },
            ],
          },
          {
            id: "w18x-lock",
            prompt: "The third move",
            readAloud: "The third stone. Your name is off the tablet. What now?",
            options: [
              { digits: "Make the screen dimmer", tell: "Dim it", isStrong: false, explanation: "A dim screen is just as open as a bright one. Lock it." },
              { digits: "Turn it face down", tell: "Hide it", isStrong: false, explanation: "Face down still opens for anyone who picks it up. Lock it." },
              { digits: "Lock the screen", tell: "Shut the door", isStrong: true, explanation: "", why: "A lock is the front door. Now the tablet is shut behind you." },
            ],
          },
          {
            id: "w18x-look",
            prompt: "The last move",
            readAloud: "The last stone. The tablet is locked. Is there one more move?",
            options: [
              { digits: "Look back and check", tell: "One last look", isStrong: true, explanation: "", why: "Things can open up behind you. One look back takes two seconds." },
              { digits: "Tell everyone I locked it", tell: "Say it out loud", isStrong: false, explanation: "Nobody needs telling. The look back is the bit that really helps." },
              { digits: "No, I'm all done now", tell: "Walk off", isStrong: false, explanation: "Almost done. Things can open up behind you, so look back once." },
            ],
          },
        ],
        hints: {
          tier1: "Close, log out, lock, then look back. Which one comes now?",
          tier2: "Close what you opened, log out, lock the screen, then look back and check.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "You finished your drawing on the family tablet. Lovely!",
            "Now leave it like a good visitor, one stone at a time.",
            "At each stone, read all three, then tap the move that comes next.",
            "[warmly] A wobbly stone tells you why, and you try again.",
          ],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] You left that tablet like a proper visitor!",
            "You closed up, logged out and locked it.",
            "[warmly] And then you looked back, the move almost everybody skips.",
          ],
        },
      },
    },
    {
      label: "Use it",
      screen: {
        type: "replyCards",
        threat: {
          raccoonLine: "A saved password here, a phone with no lock there. One tiny yes is all I need. Heh heh!",
        },
        introTitle: "The Visitor Moments",
        introSubtitle: "Four tricky moments on screens that are not just yours. Tap what a hero would do.",
        introIcon: "🎈",
        pickLabel: "What is the hero move?",
        roundNoun: "Moment",
        correctToast: "HERO MOVE!",
        wrongTitle: "Hmm, that is not the hero move",
        completeTitle: "Every moment answered!",
        completeLine: "No thank you, a lock first, a lid down, and one look back.",
        scoreNoun: "hero moves",
        rounds: [
          {
            id: "w18x-elsie",
            from: "Elsie's tablet",
            fromIcon: "📱",
            message: "Save your password on this tablet?",
            readAloud: "You are at your friend Elsie's house, on her tablet. A balloon asks to save your password.",
            replies: [
              { text: "Yes, Elsie is my friend.", isSafe: false, explanation: "Elsie is lovely, but the tablet cannot tell her from anyone else who picks it up." },
              { text: "No thank you. It's Elsie's.", isSafe: true, why: "It is not your screen, so you are a visitor. A saved password would let the next person be you.", explanation: "It is not your screen, so you are a visitor. A saved password would let the next person be you." },
              { text: "Yes, I'll be back next week.", isSafe: false, explanation: "Coming back is not the point. Anyone who picks it up before then could be you." },
            ],
          },
          {
            id: "w18x-mine",
            from: "Your phone, no lock yet",
            fromIcon: "📱",
            message: "Save your password on this phone?",
            readAloud: "This is your own phone, but it has no lock on it yet. A balloon asks to save your password.",
            replies: [
              { text: "Yes, it's mine, so it's fine.", isSafe: false, explanation: "It is yours, but with no front door, anybody who picks it up gets straight in." },
              { text: "Yes, and I'll hide my phone.", isSafe: false, explanation: "Hiding is not a lock. The front door lives in Settings, under Lock." },
              { text: "Fit a lock first.", isSafe: true, why: "Any lock beats no lock. Once your own phone has a front door, saving is fine.", explanation: "Any lock beats no lock. Once your own phone has a front door, saving is fine." },
            ],
          },
          {
            id: "w18x-email",
            from: "The family tablet",
            fromIcon: "👪",
            message: "Dad's work email is open on the screen.",
            readAloud: "You pick up the family tablet to draw. Dad's work email is open on the screen.",
            replies: [
              { text: "It's Dad's. Lid down, then draw.", isSafe: true, why: "Whose is this? Dad's. So the lid goes down, and you carry on with your drawing.", explanation: "Whose is this? Dad's. So the lid goes down, and you carry on with your drawing." },
              { text: "Read a bit, just in case it's for me.", isSafe: false, explanation: "Whose is this comes first. It is Dad's work, so it is not yours to read." },
              { text: "Delete it, to tidy up for him.", isSafe: false, explanation: "Deleting changes Dad's things. Leave his things as you found them." },
            ],
          },
          {
            id: "w18x-library",
            from: "Rosie",
            fromIcon: "👤",
            message: "Come on, we're late! You locked it already.",
            readAloud: "You logged out of the library computer and locked it. Your friend Rosie says: come on, we're late, you locked it already!",
            replies: [
              { text: "OK, it's locked, so we're done.", isSafe: false, explanation: "Locked is great, but things can open up behind you. One look back first." },
              { text: "One look back, then let's go!", isSafe: true, why: "The look back takes two seconds, and it catches what you missed.", explanation: "The look back takes two seconds, and it catches what you missed." },
              { text: "Let's turn it off at the wall.", isSafe: false, explanation: "No need. A locked screen is already a shut door. Just look back, then go." },
            ],
          },
        ],
        hints: {
          tier1: "Ask: whose screen is this, is there a lock, whose thing is it, and did I look back?",
          tier2: "Borrowed screen, no thank you. No lock, fit one first. Not yours, lid down. Locked, then look back.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Now some tricky moments land, one at a time.",
            "Each one needs its own visitor power.",
            "Listen to the moment, then tap what a hero would do.",
            "[warmly] Think about which power fits each one.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Read the moment, then tap the hero move."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Every moment got its own hero move!",
            "You said no thank you on Elsie's tablet, and you fitted a lock on your own phone first.",
            "[warmly] You put the lid down on Dad's email, and you looked back before you left.",
          ],
        },
      },
    },
  ],

  reflectionIntro: {
    type: "info",
    title: "Power Check",
    content: "Five quick questions, one for each power. Every answer tells you why, so you learn either way.",
    bullets: ["Screen Spotter", "Clean Leaver", "Door Fitter", "Lid Putter-Downer", "Balloon Popper"],
    bulletIcons: ["📱", "🔒", "🚪", "👪", "🎈"],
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
      power: "Screen Spotter",
      prompt: "You use the class laptop a lot. Why is it still a shared screen?",
      choices: [
        { text: "It is not very new", isCorrect: false, why: "Old or new makes no difference. Think about who else sits there." },
        { text: "It has no games on it", isCorrect: false, why: "What is on it does not matter. Think about who else sits there." },
        { text: "Other children use it too", isCorrect: true, why: "Anybody else using it makes it shared. So on that laptop, you are a visitor." },
        { text: "It has a really big screen", isCorrect: false, why: "Size does not matter. Think about who else sits there." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Clean Leaver",
      prompt: "You locked the tablet. Why look back as well?",
      choices: [
        { text: "Things can open behind you", isCorrect: true, why: "A shared screen can change while you put your shoes on. The look back catches it." },
        { text: "To wave goodbye to it", isCorrect: false, why: "It is not a goodbye. Think about what can change after you lock it." },
        { text: "Locks only work if watched", isCorrect: false, why: "A lock works on its own. Think about what can change after you lock it." },
        { text: "To check it is still sitting there", isCorrect: false, why: "It will still be there. Think about what can change after you lock it." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Door Fitter",
      prompt: "Grandad's tablet has no lock. Why fit one, even a simple one?",
      choices: [
        { text: "Simple locks look nice", isCorrect: false, why: "Looks are not the point. Think about a front door left wide open." },
        { text: "Tablets break if they have none", isCorrect: false, why: "It works fine without one. Think about a front door left wide open." },
        { text: "Only long, tricky codes count", isCorrect: false, why: "This is not about clever codes. Think about a front door left wide open." },
        { text: "A shut door stops most people", isCorrect: true, why: "Most people who pick up a locked tablet just put it down again. Any lock beats none." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Lid Putter-Downer",
      prompt: "Why ask whose is this, before anything else?",
      choices: [
        { text: "So you never get caught", isCorrect: false, why: "It is not about getting caught. Think about who the thing belongs to." },
        { text: "There's a person behind it", isCorrect: true, why: "Every thing on the shelf belongs to somebody. Once you know who, you know what to do." },
        { text: "To find all the fun things", isCorrect: false, why: "Fun is not the test. Think about who the thing belongs to." },
        { text: "Because grown-ups tell you to", isCorrect: false, why: "It is kinder than a rule. Think about who the thing belongs to." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Balloon Popper",
      prompt: "Why say no thank you to the balloon on a borrowed screen?",
      choices: [
        { text: "Balloons always slow the screen", isCorrect: false, why: "Speed is not the problem. Think about who picks it up next." },
        { text: "Your password is far too short", isCorrect: false, why: "Length makes no difference. Think about who picks it up next." },
        { text: "It lets the next person be you", isCorrect: true, why: "The screen cannot tell who is holding it. It just hands your account over." },
        { text: "Balloons are always fake", isCorrect: false, why: "The balloon is real. Think about who picks it up next." },
      ],
    },
  ],

  finish: {
    title: "Screen hop stopped!",
    line: "Every one of your five visitor powers is stronger now.",
    narration: {
      speaker: "adam",
      lines: [
        "[excited] Cyber Hero, you stopped the Raccoon's screen hop. Hooray!",
        "You looked back at four screens, left the tablet like a visitor, and picked every hero move.",
        "[warmly] All five of your powers are stronger now.",
        "Go on to Week 19, or head back to your map.",
      ],
    },
  },
};
