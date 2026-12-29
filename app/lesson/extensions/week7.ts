import type { HeroesExtension } from "./types";

/**
 * Week 7 Power-Up: The Raccoon's Gem Market.
 *
 * The optional extension for Week 7 (In-Game Spending: The Gem Bucks Trap),
 * about 10-15 minutes. Same world, cast and look as the week; only existing
 * art and the week's own engines; every word new. A step harder than the
 * week: the tricks are quieter. Costs repeat by the week, a bonus hides in a
 * bundle, the left-out trick comes from "your team", and the gift coins come
 * with a polite password box.
 *
 * The story: the Raccoon has opened a gem market. New boxes, new deals and new
 * gifts, and every one still wants real money or a password.
 *
 *   Opener      the Raccoon's gem market (threat scene)
 *   Spot it     oddsJar (Week 7's Odds Jar): three new boxes, spot the true
 *               card about the odds each time
 *   Build it    truePriceLever (Week 7's True-Price Lever): four deals, hold
 *               the lever to build the real receipt, then BUY or WALK AWAY
 *   Use it      chooseYourPath, device presentation (Week 7's Buy Button):
 *               five buy moments, use the rules
 *   Reflection  five "why" questions, one per power (QuickCheck, reason shown
 *               and spoken for every option, wrong = teach then try again)
 *   Finish      what you powered up; on to Week 8 or back to the map
 *
 * Fact table (every later line is written from this, standard rule 1):
 *   Jar: 100 marbles, 1 gold, 1 coin an open.
 *     Rainbow Unicorn box: 5 opens. True: box six has the same chance.
 *     Mega Rocket box: 4 opens. True: four more coins, odds did not move.
 *     Crystal Crown box: 3 opens. True: stopping saves coins.
 *     12 opens in all, 12 coins, no gold.
 *   Pouch: 6 coins.
 *     Racer Pass: 2 coins a week, "ONLY 2 LEFT!". Receipt: weeks 1 to 4,
 *       8 coins in one month, more than the pouch. Walk away.
 *     Wizard Hat: 3 coins, no rush, Mum said yes. Fair, buy (pouch 6 to 3).
 *     Lucky Bundle: 1 coin, "SALE ENDS IN 2:00!" (fake clock). Receipt: 1,
 *       +1 empty, +2 for a bonus box, 4 coins and no prize. Walk away.
 *     Shadow Cape: 4 coins, "YOUR WHOLE TEAM HAS ONE!". Receipt: 4 coins,
 *       the shop cannot know your team, no grown-up said yes. Walk away.
 *   Buy moments (5): gift of 5,000 Gem Bucks for your password (close it,
 *     tell a grown-up); Grandma's saved card on her tablet (ask Grandma);
 *     Dad says yes to the 3 coin skin (buy it, not a different one); six
 *     boxes, no dragon, "So close! Try one more?" (stop); deal ends in 1
 *     minute while Mum is in the garden (go and ask Mum).
 *
 * No word "free" or "price" anywhere (the content test bans money words), so
 * this file says "for nothing", "a gift" and "real cost".
 *
 * Every spoken string lives in this file: the recorder
 * (scripts/elevenlabs-generate-narration.mjs) reads it, so a line left to a
 * component default would play as silence. Never put a comment inside a
 * `lines: [...]` array: the recorder reads it aloud.
 */
export const WEEK_7_EXTENSION: HeroesExtension = {
  week: 7,
  title: "Week 7 Power-Up: The Raccoon's Gem Market",
  shortTitle: "Week 7 Power-Up",
  minutes: 12,
  powers: [
    { icon: "💎", label: "Coins are real money", line: "Every gem pack costs real money." },
    { icon: "🎲", label: "Boxes have no memory", line: "Every box has the same tiny chance." },
    { icon: "⚡", label: "Freeze the clock", line: "Countdowns and only two left are the rush trick." },
    { icon: "👪", label: "Ask before you buy", line: "Their money, their call, every time." },
    { icon: "🪤", label: "No coins for nothing", line: "Nobody gives game money away." },
  ],

  // Spoken on the Week 7 finish screen, over the two big buttons.
  offer: {
    blurb: "A bonus round in the Raccoon's gem market.",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, Week 7 is done!",
        "[warmly] Now you get to choose.",
        "You can go straight on to Week 8.",
        "Or you can power up what you learnt, in a bonus round with the Raccoon.",
        "Tap the one you want.",
      ],
    },
  },

  opener: {
    type: "threat",
    title: "The Raccoon's Gem Market",
    raccoonLine: "Welcome to my gem market! New boxes, quiet deals, and gifts for everyone. Just bring a card, heh heh!",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, the Raccoon has opened a gem market!",
        "His tricks are quieter now. Costs that repeat, bonus boxes, and polite gifts.",
        "So we are going to power up all five of your wallet powers.",
        "First, you will spot the truth about three new loot boxes.",
        "Then you will build the real receipt for four sneaky deals.",
        "And then you will use the rules in five buy moments.",
        "[warmly] This is a bonus, so nothing is lost if you get one wrong.",
        "Ready? Let's close his gem market.",
      ],
    },
  },

  challenges: [
    {
      label: "Spot it",
      screen: {
        type: "oddsJar",
        introTitle: "The Three New Boxes",
        introSubtitle: "Three new boxes, the same jar inside. Tap OPEN, watch the spent counter, then tap the card that is true.",
        introIcon: "🎲",
        threat: {
          raccoonLine: "New boxes, new shine! Surely THIS box is the lucky one. Keep opening, heh heh!",
        },
        openLabel: "OPEN",
        spentLabel: "Spent",
        costPerOpen: 1,
        coinWord: "coins",
        marbleTotal: 100,
        jarNote: "100 marbles. 1 gold.",
        trueToast: "TRUE!",
        wrongTitle: "That's the fib",
        completeTitle: "Three boxes, same jar!",
        completeLine: "A new box never means a better chance.",
        rounds: [
          {
            id: "w7x-unicorn",
            prize: "Rainbow Unicorn",
            oddsLine: "1 gold marble in 100",
            readAloud: "The Rainbow Unicorn box. One gold marble in a hundred. Tap OPEN five times and watch the spent counter.",
            opens: 5,
            cardPrompt: "So what is true?",
            cards: [
              { text: "Five greys in a row means gold is coming.", isTrue: false, whyWrong: "Boxes have no memory. Five grey marbles do not bring the gold one closer." },
              { text: "Box six has the same chance as box one.", isTrue: true, whyWrong: "" },
              { text: "The shop would warn you if the chance was tiny.", isTrue: false, whyWrong: "The shop wants you to keep opening. Out in the real world, it hides the jar inside the box." },
            ],
            why: "Five coins spent, five grey marbles, and the jar never changed. Box six has the same tiny chance as box one.",
          },
          {
            id: "w7x-rocket",
            prize: "Mega Rocket",
            oddsLine: "1 gold marble in 100",
            readAloud: "The Mega Rocket box. A brand new box, with the same jar inside. Four more opens.",
            opens: 4,
            cardPrompt: "So what is true?",
            cards: [
              { text: "A brand new box must be a luckier one.", isTrue: false, whyWrong: "A new box is new paint on the same jar. One gold marble in a hundred, every time." },
              { text: "Opening two at once doubles your luck.", isTrue: false, whyWrong: "Two boxes cost two coins, and each one has the same tiny chance. Only the spending doubles." },
              { text: "Four more coins, and the same chance.", isTrue: true, whyWrong: "" },
            ],
            why: "Nine coins spent across two boxes, and the gold marble is still in the jar. A new box did not change the chance.",
          },
          {
            id: "w7x-crown",
            prize: "Crystal Crown",
            oddsLine: "1 gold marble in 100",
            readAloud: "The Crystal Crown box. Same jar again. Three more opens, then decide what is true.",
            opens: 3,
            cardPrompt: "So what is true?",
            cards: [
              { text: "Stopping now keeps the rest of your coins.", isTrue: true, whyWrong: "" },
              { text: "You spent so much, so you have to keep going.", isTrue: false, whyWrong: "Spent coins are gone either way. The next box still has the same tiny chance, so stopping is smart." },
              { text: "A friend won gold, so your box is next.", isTrue: false, whyWrong: "Your friend's box and your box do not know each other. Every box is one in a hundred." },
            ],
            why: "Twelve coins in three boxes, and no gold. Stopping is how you win against a jar like this.",
          },
        ],
        hints: {
          tier1: "Look at the jar. Did the gold marble move? Did the chance change?",
          tier2: "Every box is the same jar: one gold, ninety-nine grey. A new box, a friend's win or coins already spent change nothing.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "The Raccoon has three new boxes, with new names and new shine.",
            "Inside each one is the same jar. One gold marble, ninety-nine grey.",
            "Tap OPEN until the button stops, and watch the spent counter climb.",
            "Then tap the card that is true. Some fibs sound very sensible.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Tap OPEN and watch the marble roll out."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Three new boxes, and the same jar every time!",
            "New shine, a friend's win, or coins already spent. None of them changed the chance.",
            "[warmly] Twelve coins gone, and stopping was the smart move.",
          ],
        },
      },
    },
    {
      label: "Build it",
      screen: {
        type: "truePriceLever",
        introTitle: "The Long Receipt",
        introSubtitle: "Four quiet deals. Hold the lever to build the real receipt, line by line, then BUY or WALK AWAY.",
        introIcon: "🧾",
        threat: {
          raccoonLine: "Only two coins a week! Just one coin! Your whole team has one! Nobody reads to the bottom of a receipt, heh heh!",
        },
        shopLabel: "THE GEM MARKET",
        leverHint: "Pull the lever and HOLD it to build the real receipt!",
        buyLabel: "BUY",
        walkLabel: "WALK AWAY",
        fakeStamp: "FAKE",
        completeTitle: "Every receipt built!",
        completeLine: "The receipt tells the truth. The sign does not.",
        startCoins: 6,
        deals: [
          {
            id: "w7x-pass",
            name: "Racer Pass",
            art: "pass",
            priceTag: "2 coins a week",
            pressure: "ONLY 2 LEFT!",
            pressureFake: true,
            advertised: 2,
            trueCost: 8,
            receipt: [
              { label: "Week 1", amount: "2 coins", bad: true },
              { label: "Week 2", amount: "+2", bad: true },
              { label: "Week 3", amount: "+2", bad: true },
              { label: "Week 4", amount: "+2", bad: true },
              { label: "It keeps going", amount: "+2 +2", bad: true },
            ],
            totalLabel: "REAL COST: 8 coins in one month",
            stamp: "TRICK!",
            rightMove: "walk",
            readAloud: "First deal: a Racer Pass, two coins a week, and only two left, says the sign. Pull the lever and hold it.",
            why: "Two coins every week is eight coins in one month, more than your whole pouch. And only two left was the rush trick.",
            teach: {
              title: "The cost keeps coming",
              body: "Two coins a week sounds small, but it never stops. In one month it is eight coins, and only two left was there to hurry you.",
              tip: "When a cost repeats, add it up first.",
            },
          },
          {
            id: "w7x-hat",
            name: "Wizard Hat",
            art: "hat",
            priceTag: "3 coins",
            advertised: 3,
            trueCost: 3,
            receipt: [
              { label: "Wizard Hat", amount: "3 coins", bad: false },
              { label: "Hidden costs", amount: "none", bad: false },
              { label: "Rush", amount: "none, here all year", bad: false },
              { label: "Mum said", amount: "yes, go ahead", bad: false },
            ],
            totalLabel: "REAL COST: 3 coins",
            stamp: "FAIR!",
            rightMove: "buy",
            readAloud: "Next: a Wizard Hat, three coins, and Mum already said yes to it. Pull the lever and check.",
            why: "Three coins on the tag and three on the receipt, no rush, and Mum said yes. A fair deal with a real yes is fine to buy.",
            teach: {
              title: "That one was fair",
              body: "Walking away is never a disaster. But the receipt matched the tag, nothing rushed you, and Mum said yes. A hero can take that deal.",
              tip: "Fair cost, no rush, and a grown-up's yes: you can buy it.",
            },
          },
          {
            id: "w7x-bundle",
            name: "Lucky Bundle",
            art: "box",
            priceTag: "1 coin!",
            pressure: "SALE ENDS IN 2:00!",
            countdown: true,
            advertised: 1,
            trueCost: 4,
            receipt: [
              { label: "Lucky Bundle", amount: "1 coin", bad: true },
              { label: "Empty! Try again", amount: "+1", bad: true },
              { label: "Bonus box, buy 2 more", amount: "+2", bad: true },
              { label: "Countdown", amount: "FAKE, it resets", bad: true },
            ],
            totalLabel: "REAL COST: 4 coins, and no prize",
            stamp: "TRICK!",
            rightMove: "walk",
            readAloud: "A Lucky Bundle for one coin, and the sale ends in two minutes, says the sign. Pull the lever and build the real receipt.",
            why: "One coin became four, the bonus box cost two more, and the clock was fake. Walking away kept your pouch full.",
            teach: {
              title: "The bundle grew!",
              body: "One coin is the bait. Then one more, then two more for a bonus box. And the clock resets, so there was never any rush.",
              tip: "Read the whole receipt, not just the first line.",
            },
          },
          {
            id: "w7x-cape",
            name: "Shadow Cape",
            art: "cape",
            priceTag: "4 coins",
            pressure: "YOUR WHOLE TEAM HAS ONE!",
            pressureFake: true,
            advertised: 4,
            trueCost: 4,
            receipt: [
              { label: "Shadow Cape", amount: "4 coins", bad: false },
              { label: "Whole team has one?", amount: "shop cannot know", bad: true },
              { label: "Grown-up said yes?", amount: "not yet", bad: true },
            ],
            totalLabel: "REAL COST: 4 coins, and nobody said yes",
            stamp: "TRICK!",
            rightMove: "walk",
            readAloud: "Last deal: a Shadow Cape, four coins, and your whole team has one, says the sign. Pull the lever and read every line.",
            why: "The shop cannot know what your team has, and nobody said yes to this buy. Walk away, then ask first.",
            teach: {
              title: "The left-out trick",
              body: "Your whole team has one is there to make you feel left out. The shop cannot know what your team has, and no grown-up said yes.",
              tip: "Feel left out at the shop? That is the trick. Walk away and ask.",
            },
          },
        ],
        hints: {
          tier1: "Read the receipt, not the sign. Red lines mean a trick or a cost that grows.",
          tier2: "Costs that repeat, bonus boxes, fake clocks, the left-out sign: walk away. A calm cost with a grown-up's yes: buy.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Time to build some real receipts.",
            "These deals are quieter. Costs that repeat, bonus boxes, and signs about your team.",
            "Pull the lever down and hold it. The receipt builds, line by line.",
            "Then tap buy, or walk away. Read every line before you choose.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Pull the lever down and hold it until the receipt is built."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Every receipt built!",
            "A cost that repeats, a growing bundle, and a left-out sign. You read past all of them.",
            "[warmly] And the fair hat, with Mum's yes, was yours.",
          ],
        },
      },
    },
    {
      label: "Use it",
      screen: {
        type: "chooseYourPath",
        presentation: "device",
        speakScenarios: true,
        introTitle: "The Ask Button",
        introSubtitle: "Five buy moments. Two cards that look the same. Use your wallet powers to pick the hero move.",
        introIcon: "👪",
        completeTitle: "Every buy moment decided!",
        completeLine: "Their money, their call, every time.",
        threat: {
          raccoonLine: "A gift here, a saved card there, a clock ticking down. Surely ONE of them gets a tap, heh heh!",
        },
        scenarios: [
          {
            setup: "A pop-up says: 'A gift for you! 5,000 Gem Bucks. Just type your password to collect.'",
            frame: { appName: "Gem Market", icon: "🎁" },
            safeKind: "pause",
            wrongTitle: "Hmm, a gift that wants a password",
            wrongTip: "Nobody gives game money away. A gift that needs your password is fishing for it.",
            choices: [
              { text: "Type it in, it is a gift for me", isSafe: false, consequence: "Nobody gives game money away. The gift was the bait, and your password was what it wanted." },
              { text: "Close it and tell a grown-up", isSafe: true, consequence: "Hero move! Coins never come for nothing, so it was a trap. Closing it and telling a grown-up keeps your account safe." },
            ],
          },
          {
            setup: "Your cousin says: 'Use Grandma's tablet. Her card is saved, so it is just one tap!'",
            frame: { appName: "Gem Market", icon: "💎" },
            safeKind: "ask",
            wrongTitle: "Hmm, saved is not the same as allowed",
            wrongTip: "A saved card is real money with a shortcut. Ask the grown-up whose money it is.",
            choices: [
              { text: "Ask Grandma first, it is her money", isSafe: true, consequence: "Exactly. It is her money, so it is her call. If she says yes, then buying is fine." },
              { text: "Tap it, Grandma will not mind at all", isSafe: false, consequence: "Grandma's card is Grandma's real money, and she did not get a say. Saved does not mean allowed." },
            ],
          },
          {
            setup: "Dad is sitting next to you. He says: 'Yes, you can buy the 3 coin skin.' The shop asks: buy the skin?",
            frame: { appName: "Gem Market", icon: "🎮" },
            safeKind: "go",
            wrongTitle: "Hmm, one yes covers one buy",
            wrongTip: "A yes is for the thing you asked about. Anything else needs its own ask.",
            choices: [
              { text: "Buy the 5 coin skin instead, it is cooler", isSafe: false, consequence: "Dad said yes to the three coin skin, not a different one. One yes covers one buy, so a new buy needs a new ask." },
              { text: "Tap BUY, Dad said yes to this one", isSafe: true, consequence: "Perfect. Dad said yes, he is right there, and it is his money. Asking first made this buy fine." },
            ],
          },
          {
            setup: "You opened 6 boxes and got no dragon. The game says: 'So close! Try one more?'",
            frame: { appName: "Gem Market", icon: "🎲" },
            safeKind: "pause",
            wrongTitle: "Hmm, the box has no memory",
            wrongTip: "No box is ever due. Stop, close the shop, and keep your coins.",
            choices: [
              { text: "One more, the dragon must be next", isSafe: false, consequence: "Boxes have no memory. Box seven has the same tiny chance as box one, and every try is real money." },
              { text: "Stop opening and close the shop", isSafe: true, consequence: "Hero move! So close is a feeling the box is built to give you. Stopping is how you keep your coins." },
            ],
          },
          {
            setup: "The shop flashes: 'Deal ends in 1 minute!' Mum is out in the garden.",
            frame: { appName: "Gem Market", icon: "⏰" },
            safeKind: "ask",
            wrongTitle: "Hmm, the clock made that choice",
            wrongTip: "A real deal can wait one minute for a grown-up. If it cannot wait, it is a trick.",
            choices: [
              { text: "Go and ask Mum, the deal can wait", isSafe: true, consequence: "Exactly. A real deal can wait for a grown-up. If it cannot wait one minute, it was a trick." },
              { text: "Buy it quickly and tell Mum about it after", isSafe: false, consequence: "The clock made the choice, not you, and it was not your money. Deals like this come back again and again." },
            ],
          },
        ],
        narration: {
          speaker: "adam",
          lines: [
            "Last challenge. Five buy moments, and I will read each one.",
            "Below it, two cards that look the same. Read both, then tap the hero move.",
            "Sometimes the hero move is to ask or to stop. Sometimes it is to buy, because a grown-up said yes.",
            "[warmly] Use every wallet power you have.",
          ],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Every buy moment decided!",
            "No gift coins, no saved card, and no ticking clock got a tap from you.",
            "[warmly] And when Dad said yes, you knew it was fine to buy.",
          ],
        },
      },
    },
  ],

  reflectionIntro: {
    type: "info",
    title: "Power Check",
    content: "Five quick questions, one for each power. Every answer tells you why, so you learn either way.",
    bullets: ["Coins are real money", "Boxes have no memory", "Freeze the clock", "Ask before you buy", "No coins for nothing"],
    bulletIcons: ["💎", "🎲", "⚡", "👪", "🪤"],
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
      power: "Coins are real money",
      prompt: "A shop sells 800 gems. Why should you count them back into coins?",
      choices: [
        { text: "Gems are pretend, so it does not matter", isCorrect: false, why: "Gems feel pretend, but someone paid real money for them. That is why you count." },
        { text: "So you can buy more gems next time", isCorrect: false, why: "Counting is not for buying more. It shows you what the gems really cost." },
        { text: "Gems are real money in a costume", isCorrect: true, why: "Fun names hide real money. Counting takes the costume off, so you see the real cost." },
        { text: "Because the shop asks you to count", isCorrect: false, why: "The shop never asks you to count. It hopes you will not." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Boxes have no memory",
      prompt: "You opened five loot boxes and got no gold. Why is box six no better?",
      choices: [
        { text: "Every box has the same tiny chance", isCorrect: true, why: "Boxes have no memory. Box six has the same one in a hundred as box one." },
        { text: "Box six is a different colour", isCorrect: false, why: "Colour changes nothing. Think about the jar inside every box." },
        { text: "The shop takes the gold out after five", isCorrect: false, why: "The gold marble stays in the jar. Think about the chance inside every box." },
        { text: "Five boxes are not enough tries", isCorrect: false, why: "More boxes do not help. Every one costs a coin and has the same chance." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Freeze the clock",
      prompt: "A shop says, only two left, buy now! Why does it say that?",
      choices: [
        { text: "Because the shop is nearly empty", isCorrect: false, why: "A game shop can always make more. Think about how only two left makes you feel." },
        { text: "To help you pick the best one", isCorrect: false, why: "It is not helping you. Think about what hurrying makes you skip." },
        { text: "Because the thing is very special", isCorrect: false, why: "Special or not, the sign is there for a reason. Think about your racing heart." },
        { text: "So you buy fast and do not think", isCorrect: true, why: "Only two left is the rush trick. Freeze the clock, read the real cost, then decide." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Ask before you buy",
      prompt: "A grown-up's card is saved in the game. Why do you still ask first?",
      choices: [
        { text: "Saved cards stop working after a little while", isCorrect: false, why: "That is not it. Think about whose money is on the card." },
        { text: "It is their money, so it is their call", isCorrect: true, why: "Saved does not mean allowed. Their money, their call, every time." },
        { text: "The game might take the coins twice", isCorrect: false, why: "That is not the reason. Even one tap spends someone else's money." },
        { text: "Asking makes the game load faster", isCorrect: false, why: "Asking has nothing to do with the game. It is about whose money it is." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "No coins for nothing",
      prompt: "A pop-up offers coins for nothing. Just log in here! Why is it a trap?",
      choices: [
        { text: "Pop-ups are always too slow", isCorrect: false, why: "Slow or fast, that is not it. Think about what it asks you to type." },
        { text: "You already have lots of coins", isCorrect: false, why: "Lots of coins or none, the pop-up is still a trap. Think about what it wants." },
        { text: "Nobody gives game money away", isCorrect: true, why: "Coins cost real money, so nobody hands them out. Log in here is fishing for your password." },
        { text: "Logging in takes far too long", isCorrect: false, why: "Long or short, that is not it. Think about why a stranger would hand out coins." },
      ],
    },
  ],

  finish: {
    title: "Gem market closed!",
    line: "All five of your wallet powers are stronger now.",
    narration: {
      speaker: "adam",
      lines: [
        "[excited] Cyber Hero, his gem market is closed!",
        "You spotted the truth about the boxes, built every receipt, and used the rules in every buy moment.",
        "[warmly] All five of your wallet powers are stronger now.",
        "Go on to Week 8, or head back to your map.",
      ],
    },
  },
};
