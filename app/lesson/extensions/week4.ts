import type { HeroesExtension } from "./types";

/**
 * Week 4 Power-Up: The Raccoon's Night Fair.
 *
 * The optional extension for Week 4 (Scams and Tricks: Real or Fake?), about
 * 10-15 minutes. Same world, cast and look as the week; only existing art and
 * the week's own engines; every word new. A step harder than the week: the
 * tricks stop shouting. Copycat senders hide ONE tiny swap, bad habits sound
 * sensible, and scam offers are quiet and polite.
 *
 * The story: the Raccoon's carnival has become a quiet night fair. Polite
 * words, tiny swaps, small prizes, and every one still wants something.
 *
 *   Opener      the Raccoon's night fair (threat scene)
 *   Spot it     nameTagCheck (Week 4's Name Tag Check): four senders, the
 *               swaps down to one letter or one ending
 *   Build it    firewallBuilder (Week 4's No-Bite Wall): six safe habits,
 *               four bad ones that sound sensible
 *   Use it      stringsAttached (Week 4's Strings Attached): six quiet,
 *               polite offers; follow each string
 *   Reflection  five "why" questions, one per power (QuickCheck, reason shown
 *               and spoken for every option, wrong = teach then try again)
 *   Finish      what you powered up; on to Week 5 or back to the map
 *
 * Fact table (every later line is written from this, standard rule 1):
 *   Senders (4, one real):
 *     Bubble Racers (game): name and address match; ending .co, not .com.
 *       One swap: copycat.
 *     Lantern Lane Library: every piece matches. Real.
 *     Wobble Wheels (game): name W0bble Wheels (a zero for the O); address and
 *       ending match. One swap: copycat.
 *     Puddle Hill School: name matches; address office@puddle-hill (an extra
 *       dash); ending .win, not .org. Two swaps: copycat.
 *   Bricks: safe (6) stop and take a breath; check who really sent it; ask
 *     what does it want; notice if it rushes you; compare names letter by
 *     letter; show a grown-up every time. Bad (4) tap the button to check;
 *     reply to ask the sender; delete it and tell nobody; hurry before the
 *     timer ends.
 *   Offers (6): sad game pet, type your password (password); mystery box,
 *     pay for delivery (money); 3 minutes left, tap to save your castle
 *     (tap); "please type your password to check your account" (password);
 *     Grandad, see you at lunch on Sunday (nothing); swim club, the pool is
 *     shut on Monday (nothing).
 *
 * Every spoken string lives in this file: the recorder
 * (scripts/elevenlabs-generate-narration.mjs) reads it, so a line left to a
 * component default would play as silence. Never put a comment inside a
 * `lines: [...]` array: the recorder reads it aloud.
 */
export const WEEK_4_EXTENSION: HeroesExtension = {
  week: 4,
  title: "Week 4 Power-Up: The Raccoon's Night Fair",
  shortTitle: "Week 4 Power-Up",
  minutes: 12,
  powers: [
    { icon: "🪤", label: "Follow the string", line: "A scam always wants something back." },
    { icon: "🎁", label: "Too good to be true", line: "A giant prize from a stranger is bait." },
    { icon: "🔔", label: "Rushed is a red flag", line: "Countdowns and scary warnings are the trick." },
    { icon: "🎭", label: "Spot the copycat", line: "Almost-right is all-wrong." },
    { icon: "✋", label: "Don't bite", line: "Stop. Check. Show a grown-up." },
  ],

  // Spoken on the Week 4 finish screen, over the two big buttons.
  offer: {
    blurb: "A bonus round against the Raccoon's night fair.",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, Week 4 is done!",
        "[warmly] Now you get to choose.",
        "You can go straight on to Week 5.",
        "Or you can power up what you learnt, in a bonus round with the Raccoon.",
        "Tap the one you want.",
      ],
    },
  },

  opener: {
    type: "threat",
    title: "The Raccoon's Night Fair",
    raccoonLine: "No more shouting! My night fair is quiet and polite. One tiny swap, one small prize, and nobody notices, heh heh!",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, the Raccoon has opened a night fair!",
        "His tricks are quieter now. Polite words, tiny swaps, and small prizes.",
        "So we are going to power up all five of your trick-catching powers.",
        "First, you will spot copycat senders with the tiniest swaps.",
        "Then you will build a stronger no-bite wall.",
        "And then you will follow some quiet strings, to see what each message wants.",
        "[warmly] This is a bonus, so nothing is lost if you get one wrong.",
        "Ready? Let's switch off his night fair.",
      ],
    },
  },

  challenges: [
    {
      label: "Spot it",
      screen: {
        type: "nameTagCheck",
        introTitle: "The Copycat Check",
        introSubtitle: "The real sender's tag is on top. The swaps are tiny now. Mark every piece that does not match.",
        introIcon: "🔍",
        threat: {
          raccoonLine: "One missing letter. One little zero. Nobody reads a name that closely, heh heh!",
        },
        stampLabel: "SWAPPED!",
        closeLabel: "CLOSE THE BOOTH",
        realSeal: "REAL SENDER",
        fakeSeal: "COPYCAT!",
        realToast: "BOOTH CLOSED: REAL SENDER!",
        fakeToast: "BOOTH CLOSED: COPYCAT!",
        wrongTitle: "Compare the pieces again!",
        completeTitle: "Every tag checked!",
        completeLine: "Every name, every address, every ending checked.",
        cases: [
          {
            id: "w4x-bubble",
            realChunks: ["Bubble Racers", "help@bubbleracers", ".com"],
            chunks: [
              { text: "Bubble Racers", isWrong: false, teach: "Look at the name again. Bubble Racers matches the tag above exactly, so lift that mark." },
              { text: "help@bubbleracers", isWrong: false, teach: "The address matches the real one letter for letter. Lift that mark." },
              { text: ".co", isWrong: true, teach: "Look at the ending. The real one ends dot com. This one is dot co, with the M missing. That is swapped." },
            ],
            readAloud: "A message says it's from Bubble Racers, your game. Compare its name, its address and its ending with the real tag above, piece by piece.",
            rightWhy: "The name and the address matched, but the ending was dot co, not dot com. One swapped piece makes a copycat.",
          },
          {
            id: "w4x-library",
            realChunks: ["Lantern Lane Library", "books@lanternlane", ".org"],
            chunks: [
              { text: "Lantern Lane Library", isWrong: false, teach: "The name matches the real one exactly. Lift that mark." },
              { text: "books@lanternlane", isWrong: false, teach: "The address matches the real one letter for letter. Lift that mark." },
              { text: ".org", isWrong: false, teach: "Dot org is the library's real ending, the same as above. Lift that mark." },
            ],
            readAloud: "A message says it's from Lantern Lane Library. Compare its name, its address and its ending with the real tag above, piece by piece.",
            rightWhy: "Every piece matched the real tag, letter for letter. No swaps, so it really is the library.",
          },
          {
            id: "w4x-wobble",
            realChunks: ["Wobble Wheels", "team@wobblewheels", ".com"],
            chunks: [
              { text: "W0bble Wheels", isWrong: true, teach: "Look at the name. There is a zero where the O should be. One tiny swap makes a copycat." },
              { text: "team@wobblewheels", isWrong: false, teach: "The address matches the real one letter for letter. Lift that mark." },
              { text: ".com", isWrong: false, teach: "The ending, dot com, matches the real one. Lift that mark." },
            ],
            readAloud: "A message says it's from Wobble Wheels, your racing game. Compare its name, its address and its ending with the real tag above. Look very closely.",
            rightWhy: "Just one swap, a zero hiding where the O should be. One swapped piece is enough to make a copycat.",
          },
          {
            id: "w4x-school",
            realChunks: ["Puddle Hill School", "office@puddlehill", ".org"],
            chunks: [
              { text: "Puddle Hill School", isWrong: false, teach: "The name matches the real one exactly. Lift that mark." },
              { text: "office@puddle-hill", isWrong: true, teach: "Look at the address. There is an extra dash in it. Different from the real one means swapped." },
              { text: ".win", isWrong: true, teach: "Look at the ending. The real one is dot org. Dot win is a weird ending, so it is swapped." },
            ],
            readAloud: "A message says it's from Puddle Hill School. Compare its name, its address and its ending with the real tag above, piece by piece.",
            rightWhy: "The name was perfect, but the address had an extra dash and the ending was dot win. Almost-right is all-wrong.",
          },
        ],
        hints: {
          tier1: "Compare one piece at a time: the name, the address, the ending. Same as above? Leave it. Different? Mark it.",
          tier2: "I named a piece. Find it. Swapped means mark it. Matching means lift the mark.",
          tier3: "Let me help. I fixed that one piece for you. Now close the booth.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "The real sender's tag is on top. The one to check hangs underneath.",
            "This time the swaps are tiny. Sometimes just one letter, or one ending.",
            "Tap any piece that does not match to mark it swapped, then close the booth.",
            "[warmly] If every piece matches, mark nothing. Some senders are real.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Compare each piece with the one above it. Tap a piece that does not match, then close the booth."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Every tag checked!",
            "A missing letter, a zero for an O, an extra dash. You spotted them all.",
            "[warmly] And the real library got through.",
          ],
        },
      },
    },
    {
      label: "Build it",
      screen: {
        type: "firewallBuilder",
        introTitle: "The Stronger Wall",
        introSubtitle: "Lay every safe habit into the wall. Some bad habits sound sensible, so listen closely.",
        introIcon: "🧱",
        threat: {
          raccoonLine: "Just tap it to check. Just reply to ask. My bad bricks sound SO sensible, heh heh!",
        },
        wallLabel: "THE NO-BITE WALL",
        binLabel: "THROW IT OUT",
        layToast: "BRICK LAID!",
        binToast: "BINNED!",
        completeTitle: "Stronger wall built!",
        completeLine: "A wall the Raccoon cannot get through.",
        bricks: [
          { id: "w4x-breath", text: "Stop and take a breath", good: true, readAloud: "Stop and take a breath.", why: "Stopping first is step one. A trick cannot work while you are still.", whyWrong: "Stopping first is step one of not biting. That brick belongs in the wall." },
          { id: "w4x-sender", text: "Check who really sent it", good: true, readAloud: "Check who really sent it.", why: "Checking the sender is step two. Copycats fall apart when you look.", whyWrong: "Checking who really sent it is a safe habit. Lay it in the wall." },
          { id: "w4x-want", text: "Ask: what does it want?", good: true, readAloud: "Ask: what does it want?", why: "Asking what it wants shows you the string. That is a safe habit.", whyWrong: "Asking what it wants is how you spot a scam. It belongs in the wall." },
          { id: "w4x-rush", text: "Notice if it rushes you", good: true, readAloud: "Notice if it rushes you.", why: "Noticing the rush catches the hurry-up trick. That is a safe habit.", whyWrong: "Feeling rushed is the red flag, so noticing it keeps you safe. Lay it in the wall." },
          { id: "w4x-letters", text: "Compare names letter by letter", good: true, readAloud: "Compare names letter by letter.", why: "Comparing letter by letter catches the copycats. That is a safe habit.", whyWrong: "Comparing letter by letter is how you catch a swap. It belongs in the wall." },
          { id: "w4x-show", text: "Show a grown-up every time", good: true, readAloud: "Show a grown-up every time.", why: "Showing a grown-up is step three, and it beats every trick.", whyWrong: "Showing a grown-up is step three of not biting. It belongs in the wall." },
          { id: "w4x-tap-check", text: "Tap the button to check", good: false, readAloud: "Tap the button to check.", why: "A tap to check is still a tap, and a tap is a bite. Into the bin!", whyWrong: "A tap to check is still a bite, and the trick only needs one tap. This one goes in the bin." },
          { id: "w4x-reply", text: "Reply to ask the sender", good: false, readAloud: "Reply to ask the sender.", why: "Replying tells the trickster you are there. That is a bite, so bin it.", whyWrong: "Replying to a trick is still biting, because the sender is the trick. This brick goes in the bin." },
          { id: "w4x-delete", text: "Delete it and tell nobody", good: false, readAloud: "Delete it and tell nobody.", why: "Deleting it skips the showing. A grown-up cannot help with what they never see. Bin it.", whyWrong: "Deleting it skips step three, and a grown-up should see it. This brick goes in the bin." },
          { id: "w4x-hurry", text: "Hurry before the timer ends", good: false, readAloud: "Hurry before the timer ends.", why: "Hurrying is exactly what the trick wants. Into the bin!", whyWrong: "Hurrying is the trick working on you, and a timer is a red flag. This one goes in the bin." },
        ],
        hints: {
          tier1: "Ask: does this brick stop, check or show? Then it goes in the wall. If it taps, replies, hides or hurries, bin it.",
          tier2: "Wall: stop, check who sent it, ask what it wants, notice a rush, compare letters, show a grown-up. Bin: tap, reply, delete and hide, hurry.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Time to build a stronger no-bite wall.",
            "Some bad habits now sound sensible, so listen closely to every brick.",
            "If it is a safe habit, tap a column to lay it in the wall. If not, tap the bin.",
            "[warmly] Stop. Check. Show. Every safe brick makes the wall stronger.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Listen to the brick. A safe habit? Tap a column. A bad habit? Tap the bin."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] The wall is built, and it is stronger than ever!",
            "Even the bad habits that sounded sensible went in the bin.",
            "[warmly] Stop. Check. Show. No bite, no trick.",
          ],
        },
      },
    },
    {
      label: "Use it",
      screen: {
        type: "stringsAttached",
        introTitle: "The Quiet Strings",
        introSubtitle: "These offers are quiet and polite. Follow each string to what it really wants.",
        introIcon: "🎈",
        threat: {
          raccoonLine: "No more shouting. Please and thank you, then a teeny string. Polite tricks catch the most, heh heh!",
        },
        scamToast: "STRING FOLLOWED: A TRICK!",
        fairToast: "NO STRINGS: A REAL ONE!",
        completeTitle: "Every quiet string followed!",
        completeLine: "Please and thank you could not fool you.",
        offers: [
          {
            id: "w4x-pet",
            text: "Your game pet is sad! Type your password to feed it",
            readAloud: "Your game pet is sad! Type your password to feed it.",
            wants: "password",
            why: "A sad pet is the costume. Typing your password is the string, and your password is yours alone.",
            nudge: "Look at what this message asks you to type. That is where its string is tied.",
          },
          {
            id: "w4x-box",
            text: "You won a mystery box! Just pay for the delivery",
            readAloud: "You won a mystery box! Just pay for the delivery.",
            wants: "money",
            why: "You never entered anything, and paying for delivery is the string. It wants money.",
            nudge: "Something here needs paying for. Follow the string to that.",
          },
          {
            id: "w4x-castle",
            text: "Only 3 minutes left! Tap now to save your castle",
            readAloud: "Only 3 minutes left! Tap now to save your castle.",
            wants: "tap",
            why: "A countdown pushes you to tap without thinking. The tap is the hook.",
            nudge: "It asks for no password and no money. So what does it want you to do, fast?",
          },
          {
            id: "w4x-grandad",
            text: "Grandad: see you at lunch on Sunday!",
            readAloud: "Grandad: see you at lunch on Sunday!",
            wants: "nothing",
            why: "Grandad is someone you know, and the message asks for nothing. No strings, so it is real.",
            nudge: "Read Grandad's message again. Does it ask you for anything at all?",
          },
          {
            id: "w4x-account",
            text: "Please type your password to check your account",
            readAloud: "Please type your password to check your account.",
            wants: "password",
            why: "A real game never asks for your password in a message, even a polite one. The string ties to your password.",
            nudge: "Polite words, but look at what it wants you to type.",
          },
          {
            id: "w4x-swim",
            text: "Swim club: the pool is shut on Monday",
            readAloud: "Swim club: the pool is shut on Monday.",
            wants: "nothing",
            why: "Your swim club is just telling you something. No ask, no string. It is real.",
            nudge: "Does the swim club ask you for anything? Check for a string before you tie one.",
          },
        ],
        hints: {
          tier1: "Ask: does it WANT something from me? A password, money, or one quick tap?",
          tier2: "Polite words do not change the string. Real messages just tell you things and want nothing back.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Last challenge. These messages are quiet and polite.",
            "Tap a balloon and I will read its offer.",
            "Then tap the token its string really leads to. Your password, your money, your tap, or nothing at all.",
            "[warmly] Polite words can still hide a string. Follow every one.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Tap a balloon to hear its offer. Then tap the token its string really leads to."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Every string followed!",
            "Polite words could not hide a password grab, a delivery payment or a countdown tap.",
            "[warmly] And the messages with no strings got a warm welcome.",
          ],
        },
      },
    },
  ],

  reflectionIntro: {
    type: "info",
    title: "Power Check",
    content: "Five quick questions, one for each power. Every answer tells you why, so you learn either way.",
    bullets: ["Follow the string", "Too good to be true", "Rushed is a red flag", "Spot the copycat", "Don't bite"],
    bulletIcons: ["🪤", "🎁", "🔔", "🎭", "✋"],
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
      power: "Follow the string",
      prompt: "A polite message asks you to type your password. Why is it still a scam?",
      choices: [
        { text: "Polite messages are always scams", isCorrect: false, why: "Lots of polite messages are real. Look at what this one wants from you." },
        { text: "It wants something back from you", isCorrect: true, why: "Polite or loud, a scam always wants something back. Here, it wants your password." },
        { text: "Passwords take far too long to type in", isCorrect: false, why: "Long or short, that is not it. Think about what the message wants." },
        { text: "Messages should never say please", isCorrect: false, why: "Please is fine. Look at what the message asks you to hand over." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Too good to be true",
      prompt: "Someone you do not know says you won a giant prize. Why is it bait?",
      choices: [
        { text: "Giant prizes are too big to post", isCorrect: false, why: "Big or small, that is not the reason. Think about who would hand it out." },
        { text: "Prizes only come on your birthday", isCorrect: false, why: "Prizes can come any day. Think about who is offering this one, and why." },
        { text: "Strangers are bad at choosing prizes", isCorrect: false, why: "That is not it. Think about why a stranger would give you treasure at all." },
        { text: "Nobody gives treasure to strangers", isCorrect: true, why: "A giant prize from a stranger, for nothing, is bait. Too good to be true means not true." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Rushed is a red flag",
      prompt: "A message says, only two minutes left! Why does it rush you?",
      choices: [
        { text: "So you tap before you think", isCorrect: true, why: "A racing heart does not stop to think. Feeling rushed is the red flag." },
        { text: "Because its clock is running really fast", isCorrect: false, why: "The clock is not the problem. Think about what hurrying makes you do." },
        { text: "So you can win it quicker", isCorrect: false, why: "Winning is not the point. Think about what the trick wants you to skip." },
        { text: "Because it is a busy day", isCorrect: false, why: "Busy or not, that is not it. Think about why a trick wants you fast." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Spot the copycat",
      prompt: "A sender's name has a zero where the O should be. Why does that matter?",
      choices: [
        { text: "Zeros are hard to read", isCorrect: false, why: "Hard or easy to read, look at whether it matches the real name." },
        { text: "Real names never have any numbers in them", isCorrect: false, why: "Some real names do have numbers. The clue is the swap: it does not match the real one." },
        { text: "It is a copycat dressed as the real one", isCorrect: true, why: "One tiny swap means it is not the real sender. Almost-right is all-wrong." },
        { text: "The real one forgot how to spell", isCorrect: false, why: "The real sender spells its own name right. Think about who made this one." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Don't bite",
      prompt: "A message has a big button that says claim now. What is the hero move?",
      choices: [
        { text: "Tap it once just to see", isCorrect: false, why: "One tap is a bite, and that is all the trick needs. Stop first." },
        { text: "Ask the sender to prove they are real first", isCorrect: false, why: "The sender is the trick, so its answer proves nothing. Stop, and show a grown-up." },
        { text: "Delete it and tell nobody", isCorrect: false, why: "Deleting skips the showing. A grown-up cannot help with a message they never see." },
        { text: "Stop, check, and show a grown-up", isCorrect: true, why: "Stop, so nothing gets in. Check it. Then show a grown-up. A scam only works if you bite." },
      ],
    },
  ],

  finish: {
    title: "Night fair closed!",
    line: "All five of your trick-catching powers are stronger now.",
    narration: {
      speaker: "adam",
      lines: [
        "[excited] Cyber Hero, his night fair is closed!",
        "You spotted tiny swaps, built a stronger wall, and followed every quiet string.",
        "[warmly] All five of your powers are stronger now.",
        "Go on to Week 5, or head back to your map.",
      ],
    },
  },
};
