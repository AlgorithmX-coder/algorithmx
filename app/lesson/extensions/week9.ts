import type { HeroesExtension } from "./types";

/**
 * Week 9 Power-Up: The Raccoon's Copycat Crates.
 *
 * The optional extension for Week 9 (Apps and Downloads: Spot the Fakes),
 * about 10-15 minutes. Same world (the Sorting Warehouse), cast and look as
 * the week; only existing art and engines; every
 * word new. A step harder than the week: the copycats no longer change the
 * app's name, they hide the swap in the maker or the downloads; a new app has
 * a sneaky middle choice at every step; and the app moments come from a
 * friend, or from inside the official store itself.
 *
 *   Opener      the Raccoon's copycat crates (threat scene)
 *   Spot it     nameTagCheck (Week 9's Whisker Check, app skin): four apps,
 *               one real; swaps hidden in the maker and the downloads
 *   Build it    passcodeForge (stones skin): bring a drawing app home safely,
 *               one step at a time (where, which keys, what it costs, who
 *               checks it with you)
 *   Use it      replyCards: five app moments, each its own hero move (the
 *               store, not a friend's link; yes to sounds, no to photos;
 *               close a nosy quiz; leave a copycat; show a grown-up first).
 *               Week 9's own Delivery Dock (vaultDrop, dock skin) was tried
 *               first: its button row runs off a 390px phone (an engine
 *               layout limit, reported, not changed here)
 *   Reflection  five "why" questions, one per power (QuickCheck, reason shown
 *               and spoken for every option, wrong = teach then try again)
 *   Finish      what you powered up; on to Week 10 or back to the map
 *
 * Fact table (every later line is written from this, standard rule 1):
 *   Spot it (the real app on top, the one to check underneath):
 *     Puddle Dash by Kettle Studio, 6 million downloads. Checked: maker
 *       "Kettle Studlo". One swap: copycat.
 *     Moss Monsters by Snowdrop Apps, 4 million downloads. Every piece
 *       matches. Real.
 *     Ribbon Racers by Tumble Games, 9 million downloads. Checked: "9
 *       downloads". One swap: copycat.
 *     Biscuit Bots by Lantern Labs, 2 million downloads. Checked: maker
 *       "Lantem Labs" and "40 downloads". Two swaps: copycat.
 *   Build it (Sky Painter, a drawing app): get it from the official store
 *     (not a website's button or a comment link); say yes to saving drawings
 *     only (not drawings and contacts, not every key); check what it gets
 *     paid with (not "nothing, it says so", not the download's size); a
 *     grown-up checks it with you (not nobody, not a friend who has it).
 *   Use it: Jaz says Moss Monsters is quicker from a site, tap the link;
 *     Puzzle Pond wants to play sounds and see your photos; Quiz Quest says
 *     costs nothing, type your full name and school first; the official
 *     store shows Puddle Dosh by Kettle Studlo, 11 downloads; Moon Pups is
 *     brand new in the official store and its GET button glows.
 *
 * Copy notes: the house test bans the word for "costs nothing" and the word
 * for what something costs, so the fourth power is "Cost Finder" and the
 * labels say "costs nothing". The two real store names the week uses are
 * left out here ("the official store"), so no real brand appears.
 *
 * Every spoken string lives in this file: the recorder
 * (scripts/elevenlabs-generate-narration.mjs) reads it, so a line left to a
 * component default would play as silence. Never put a comment inside a
 * `lines: [...]` array: the recorder reads it aloud.
 */
export const WEEK_9_EXTENSION: HeroesExtension = {
  week: 9,
  title: "Week 9 Power-Up: The Raccoon's Copycat Crates",
  shortTitle: "Week 9 Power-Up",
  minutes: 12,
  powers: [
    { icon: "📱", label: "One Real Shop", line: "New apps come from the official store." },
    { icon: "🎭", label: "Copycat Eyes", line: "Name, maker, downloads, letter by letter." },
    { icon: "🔑", label: "Key Checker", line: "Job keys yes, greedy keys no." },
    { icon: "🏷️", label: "Cost Finder", line: "Costs nothing? It gets paid another way." },
    { icon: "👪", label: "Four Eyes", line: "Every new app is checked together." },
  ],

  // Spoken on the Week 9 finish screen, over the two big buttons.
  offer: {
    blurb: "A bonus round against the Raccoon's sneakier copycats.",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, Week 9 is done!",
        "[warmly] Now you get to choose.",
        "You can go straight on to Week 10.",
        "Or you can power up what you learnt, in a bonus round with the Raccoon.",
        "Tap the one you want.",
      ],
    },
  },

  opener: {
    type: "threat",
    title: "The Raccoon's Copycat Crates",
    raccoonLine: "I'm BACK, with sneakier copycats! I hide the swap in the small print, where nobody looks. Heh heh!",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, the Raccoon has sneaked back into the warehouse!",
        "His copycats are sneakier now, and his crates hide their tricks in small places.",
        "So we are going to power up all five of your app powers.",
        "First, you will check some copycat apps, letter by letter.",
        "Then you will bring a new app home, one step at a time.",
        "And then you will pick the hero move for some tricky app moments.",
        "[warmly] This is a bonus, so nothing is lost if you get one wrong.",
        "Ready? Let's open those crates.",
      ],
    },
  },

  challenges: [
    {
      label: "Spot it",
      screen: {
        type: "nameTagCheck",
        skin: "app",
        pieceLabels: ["Name", "Maker", "Downloads"],
        introTitle: "The Small Print Check",
        introSubtitle: "The real app sits on top. The swaps hide in the small print now. Mark every piece that does not match.",
        introIcon: "🎭",
        threat: {
          raccoonLine: "I don't change the name any more. I change the maker, and the downloads. Who reads those? Heh heh!",
        },
        stampLabel: "SWAPPED",
        closeLabel: "CHECK DONE",
        realSeal: "REAL APP",
        fakeSeal: "COPYCAT!",
        realToast: "REAL APP!",
        fakeToast: "COPYCAT CAUGHT!",
        wrongTitle: "Check the pieces again!",
        completeTitle: "Every app checked!",
        completeLine: "Makers and downloads checked, letter by letter.",
        boardPrompt: "Compare each piece with the real app · tap a swapped piece to mark it · tap again to lift it · then tap check done",
        caughtLabel: { one: "copycat caught", many: "copycats caught" },
        cases: [
          {
            id: "w9x-puddle",
            appIcon: "🌧️",
            realChunks: ["Puddle Dash", "by Kettle Studio", "6 million downloads"],
            chunks: [
              { text: "Puddle Dash", isWrong: false, teach: "The name matches the one on top exactly. That piece checks out, so leave it clean." },
              { text: "by Kettle Studlo", isWrong: true, teach: "Read the maker's name letter by letter. Studlo is not Studio. That's a swap." },
              { text: "6 million downloads", isWrong: false, teach: "Six million downloads matches the real history. That piece checks out, so leave it clean." },
            ],
            readAloud: "The real Puddle Dash is on top. Check the one underneath: its name, its maker and its downloads, piece by piece.",
            rightWhy: "The name and the downloads matched, but the maker was spelled wrong. One swap makes a copycat.",
          },
          {
            id: "w9x-moss",
            appIcon: "🌿",
            realChunks: ["Moss Monsters", "by Snowdrop Apps", "4 million downloads"],
            chunks: [
              { text: "Moss Monsters", isWrong: false, teach: "The name matches the real Moss Monsters letter for letter. Leave that piece clean." },
              { text: "by Snowdrop Apps", isWrong: false, teach: "Snowdrop Apps is spelled exactly like the real maker. Leave that piece clean." },
              { text: "4 million downloads", isWrong: false, teach: "Four million downloads matches the real history. Leave that piece clean." },
            ],
            readAloud: "Moss Monsters is on both cards this time. Check the one underneath against the real one, piece by piece.",
            rightWhy: "Every piece matches the real Moss Monsters, letter for letter. No swaps, so this one is the real app.",
          },
          {
            id: "w9x-ribbon",
            appIcon: "🏁",
            realChunks: ["Ribbon Racers", "by Tumble Games", "9 million downloads"],
            chunks: [
              { text: "Ribbon Racers", isWrong: false, teach: "The name matches the one on top exactly. That piece checks out, so leave it clean." },
              { text: "by Tumble Games", isWrong: false, teach: "Tumble Games matches the real maker exactly. That piece checks out, so leave it clean." },
              { text: "9 downloads", isWrong: true, teach: "Read the downloads to the very end. Nine downloads is not nine million. That's a swap." },
            ],
            readAloud: "The real Ribbon Racers is on top. Check the Ribbon Racers underneath, piece by piece, all the way to the end.",
            rightWhy: "This Ribbon Racers had the right name and maker, but nine downloads is no history. One swap makes a copycat.",
          },
          {
            id: "w9x-biscuit",
            appIcon: "🍪",
            realChunks: ["Biscuit Bots", "by Lantern Labs", "2 million downloads"],
            chunks: [
              { text: "Biscuit Bots", isWrong: false, teach: "The name matches the one on top exactly. That piece checks out, so leave it clean." },
              { text: "by Lantem Labs", isWrong: true, teach: "Look very closely at the maker. Lantem is not Lantern. Two letters were squashed into one. That's a swap." },
              { text: "40 downloads", isWrong: true, teach: "Forty downloads is not two million. A real app has a history. That's a swap." },
            ],
            readAloud: "The real Biscuit Bots is on top. Check the one underneath: its name, its maker and its downloads. Look very closely.",
            rightWhy: "A squashed letter in the maker, and only forty downloads. Two swaps, so this Biscuit Bots is a copycat.",
          },
        ],
        hints: {
          tier1: "Compare each piece with the real app above it, letter by letter, right to the end.",
          tier2: "The name may be perfect. Look for a wrong letter in the maker, or a download number that is far too small.",
          tier3: "Let me help. I fixed one piece for you. Now finish the check.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "The real app is on top. The one to check sits underneath.",
            "This time the swaps are smaller. They hide in the maker, or in the downloads.",
            "Tap a piece that does not match to mark it swapped. Then tap check done.",
            "[warmly] If every piece matches, mark nothing. Some apps are the real thing.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Compare each piece with the real app above it, letter by letter."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Every app checked!",
            "You caught swaps hiding in the makers and in the downloads.",
            "[warmly] And the real Moss Monsters got through, with nothing marked.",
          ],
        },
      },
    },
    {
      label: "Build it",
      screen: {
        type: "passcodeForge",
        skin: "stones",
        promptIcon: "📱",
        builtLabel: "Your steps",
        threat: {
          raccoonLine: "A shiny drawing app, with a big button on my website! Allow, allow, allow, heh heh!",
        },
        introTitle: "Bring It Home",
        introSubtitle: "You found a drawing app called Sky Painter. Pick the safest choice at every step to bring it home.",
        introIcon: "🎨",
        meterLabel: "SAFE STEPS",
        meterCountLabel: "DONE",
        meterDoneLabel: "SAFELY HOME!",
        strikeToast: "SAFE STEP!",
        wrongTitle: "That step lets a trick in!",
        completeTitle: "Sky Painter is home safely!",
        completeLine: "The official store, job keys, the real cost, four eyes.",
        rounds: [
          {
            id: "w9x-where",
            prompt: "Where you get it",
            readAloud: "The first step. Where do you get Sky Painter?",
            options: [
              { digits: "A website's big button", tell: "It says it's faster", isStrong: false, explanation: "A website checks nothing, and faster is not safer. Get Sky Painter from the official store." },
              { digits: "The official store", tell: "It checks apps first", isStrong: true, explanation: "", why: "Get Sky Painter from the official store. It checks every app before the shelf." },
              { digits: "A link in the comments", tell: "A stranger posted it", isStrong: false, explanation: "A comment link is a stranger's parcel. Nobody checked it, so never get Sky Painter there." },
            ],
          },
          {
            id: "w9x-keys",
            prompt: "Which keys you say yes to",
            readAloud: "The next step. Sky Painter asks for some keys. Which ones do you say yes to?",
            options: [
              { digits: "Save my drawings", tell: "Its job is drawing", isStrong: true, explanation: "", why: "Saving drawings is a drawing app's job. That is a job key, so yes." },
              { digits: "Drawings and contacts", tell: "Two keys at once", isStrong: false, explanation: "Say yes to drawings, but no to contacts. A drawing app never needs those keys." },
              { digits: "Every key it asks for", tell: "Allow, allow, allow", isStrong: false, explanation: "Yes to every key hands over keys its job never needs. Only say yes to job keys." },
            ],
          },
          {
            id: "w9x-cost",
            prompt: "What it really costs",
            readAloud: "The next step. Sky Painter says it costs nothing. What do you check?",
            options: [
              { digits: "Nothing, it says so", tell: "No cost, no check", isStrong: false, explanation: "Apps cost lots to make, so they always get paid somehow. Check what this one gets paid with." },
              { digits: "How big it is", tell: "Big must be good", isStrong: false, explanation: "Big or small, that is not its cost. Check whether it gets paid with your time, your coins or your info." },
              { digits: "What it gets paid with", tell: "Ads, coins or info?", isStrong: true, explanation: "", why: "That is the one to check. Ads take your time, coin shops take coins, and nosy questions take your info." },
            ],
          },
          {
            id: "w9x-together",
            prompt: "Who checks it with you",
            readAloud: "The last step. Before you install it, who checks it with you?",
            options: [
              { digits: "A friend who has it", tell: "They say it's great", isStrong: false, explanation: "A friend's thumbs up is nice, but a grown-up checks the maker and the keys with you." },
              { digits: "A grown-up, with me", tell: "Four eyes look", isStrong: true, explanation: "", why: "Four eyes catch what two miss. Check it together, then install it together." },
              { digits: "Nobody, it's in the shop", tell: "The shop checked it", isStrong: false, explanation: "The shop checks a lot, but copycats and coin shops still sneak in. Four eyes catch what two miss." },
            ],
          },
        ],
        hints: {
          tier1: "Pick the choice that keeps every trick out.",
          tier2: "The official store, only the drawing key, check what it gets paid with, and a grown-up checks it with you.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "You found a drawing app called Sky Painter.",
            "Bring it home safely, one step at a time.",
            "Read all three choices, then tap the safest step.",
            "[warmly] Watch out for the sneaky middle choices. They still let a trick in.",
          ],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Sky Painter is home safely!",
            "The official store, job keys only, and you checked how it gets paid.",
            "[warmly] And you checked it together with a grown-up. Four eyes saw it.",
          ],
        },
      },
    },
    {
      label: "Use it",
      screen: {
        type: "replyCards",
        threat: {
          raccoonLine: "A friend's link, a greedy key, a nosy quiz, a copycat and a glowing button. Five tricks, heh heh!",
        },
        introTitle: "The App Moments",
        introSubtitle: "Five tricky app moments. Each one needs its own hero move. Tap what a hero would do.",
        introIcon: "📱",
        pickLabel: "What is the hero move?",
        roundNoun: "Moment",
        correctToast: "HERO MOVE!",
        wrongTitle: "Hmm, that is not the hero move",
        completeTitle: "Every app moment answered!",
        completeLine: "The real shop, job keys, the real cost, a copycat caught, four eyes.",
        scoreNoun: "hero moves",
        rounds: [
          {
            id: "w9x-link",
            from: "Jaz",
            fromIcon: "💬",
            message: "Moss Monsters is quicker from this site! Tap my link.",
            readAloud: "Your friend Jaz says: Moss Monsters is quicker from this site! Tap my link.",
            replies: [
              { text: "OK, I'll tap your link now.", isSafe: false, explanation: "A link to a website skips every check, even from a friend. New apps come from the official store." },
              { text: "I'll try it, then delete it.", isSafe: false, explanation: "Once it is on your device, the trick is already in. Get it from the official store instead." },
              { text: "I'll get it from the store.", isSafe: true, why: "Friend or not, a website checks nothing. The official store checks every app first.", explanation: "Friend or not, a website checks nothing. The official store checks every app first." },
            ],
          },
          {
            id: "w9x-photos",
            from: "Puzzle Pond",
            fromIcon: "🧩",
            message: "Puzzle Pond wants to: play sounds, and see your photos.",
            readAloud: "Puzzle Pond is installing. It wants to play sounds, and see your photos.",
            replies: [
              { text: "Yes to sounds, no to photos.", isSafe: true, why: "Sounds are part of a puzzle game's job. Your photos are not, so that key stays shut.", explanation: "Sounds are part of a puzzle game's job. Your photos are not, so that key stays shut." },
              { text: "Allow both, it's a real app.", isSafe: false, explanation: "Real or not, a puzzle never needs your photos. Only say yes to job keys." },
              { text: "Allow photos, for the pictures.", isSafe: false, explanation: "Puzzle pictures come with the game. Your photos are a greedy key, so say no." },
            ],
          },
          {
            id: "w9x-quiz",
            from: "Quiz Quest",
            fromIcon: "🆔",
            message: "Costs nothing! Before you play, type your full name and school.",
            readAloud: "Quiz Quest says: costs nothing! Before you play, type your full name and your school.",
            replies: [
              { text: "Type it. The quiz costs nothing.", isSafe: false, explanation: "Your name and your school are the real cost here. Close it." },
              { text: "Close it. I'd pay with my info.", isSafe: true, why: "It costs nothing to get, but your name and school would be the cost. Close it.", explanation: "It costs nothing to get, but your name and school would be the cost. Close it." },
              { text: "Just type my school, not my name.", isSafe: false, explanation: "Your school is still your info, and it shows where you are every weekday. Close it." },
            ],
          },
          {
            id: "w9x-copy",
            from: "The official store",
            fromIcon: "🎭",
            message: "Puddle Dosh, by Kettle Studlo, 11 downloads. GET it now!",
            readAloud: "In the official store: Puddle Dosh, by Kettle Studlo, with eleven downloads. Get it now!",
            replies: [
              { text: "Get it. It's in the official store.", isSafe: false, explanation: "Copycats sneak into the real shop too. Check the name, the maker and the downloads." },
              { text: "It's a copycat. Find the real one.", isSafe: true, why: "Dosh for Dash, Studlo for Studio, and only eleven downloads. Leave it and find the real Puddle Dash.", explanation: "Dosh for Dash, Studlo for Studio, and only eleven downloads. Leave it and find the real Puddle Dash." },
              { text: "Get it. The icon looks right.", isSafe: false, explanation: "Copycats copy the icon first. Its name and its maker are both swapped." },
            ],
          },
          {
            id: "w9x-get",
            from: "Moon Pups",
            fromIcon: "🐶",
            message: "Brand new in the official store. The GET button is glowing!",
            readAloud: "Moon Pups is brand new in the official store, and the get button is glowing.",
            replies: [
              { text: "Tap GET now, before it goes.", isSafe: false, explanation: "The button will still be there. Check it together with a grown-up first." },
              { text: "Get it, and tell Mum later.", isSafe: false, explanation: "Later is too late for a greedy key or a coin shop. Check together before you install." },
              { text: "Show a grown-up first.", isSafe: true, why: "Four eyes catch what two miss. Check it together, and if it's fine, install it together.", explanation: "Four eyes catch what two miss. Check it together, and if it's fine, install it together." },
            ],
          },
        ],
        hints: {
          tier1: "Ask: where did it come from, which keys does it want, what does it really cost, is it a copycat, and who checks it with me?",
          tier2: "Use the official store, say yes only to job keys, close a nosy quiz, leave a copycat, and show a grown-up first.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Now some tricky app moments pop up, one at a time.",
            "Each one needs its own hero move.",
            "Listen to the moment, then tap what a hero would do.",
            "[warmly] Some of them come from the official store. Check them all the same.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Read the moment, then tap the hero move."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Every app moment got its own hero move!",
            "You used the official store, said no to a greedy key, and closed the nosy quiz.",
            "[warmly] You left the copycat, and you showed a grown-up first.",
          ],
        },
      },
    },
  ],

  reflectionIntro: {
    type: "info",
    title: "Power Check",
    content: "Five quick questions, one for each power. Every answer tells you why, so you learn either way.",
    bullets: ["One Real Shop", "Copycat Eyes", "Key Checker", "Cost Finder", "Four Eyes"],
    bulletIcons: ["📱", "🎭", "🔑", "🏷️", "👪"],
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
      power: "One Real Shop",
      prompt: "Why do new apps come from the official store?",
      choices: [
        { text: "It is the quickest way to get them", isCorrect: false, why: "Quick is not the point. Think about who looks at an app before you get it." },
        { text: "Its buttons are the most colourful", isCorrect: false, why: "Colours are not the point. Think about who looks at an app before you get it." },
        { text: "It checks apps before the shelf", isCorrect: true, why: "The official store checks every app first. A website or a pop-up checked nothing." },
        { text: "Websites never have any games", isCorrect: false, why: "Websites have lots of games. Think about who checked them before you get one." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Copycat Eyes",
      prompt: "Why check the maker's name, not just the app's name?",
      choices: [
        { text: "A swap can hide in the maker", isCorrect: true, why: "Copycats change one tiny piece. The name can match while the maker is spelled wrong." },
        { text: "Makers' names are more fun to read", isCorrect: false, why: "Fun is not the point. Think about where a copycat can hide its swap." },
        { text: "The maker chooses the app's icon", isCorrect: false, why: "Icons get copied anyway. Think about where a copycat can hide its swap." },
        { text: "Longer names are always safer ones", isCorrect: false, why: "Long or short, think about where the swap might hide." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Key Checker",
      prompt: "A puzzle app asks to know where you are. Why say no?",
      choices: [
        { text: "Saying no makes the app quicker", isCorrect: false, why: "Speed is not the point. Think about what a puzzle's job really needs." },
        { text: "That key costs lots of coins", isCorrect: false, why: "Keys do not cost coins. Think about what a puzzle's job really needs." },
        { text: "Puzzle apps are just for grown-ups", isCorrect: false, why: "Puzzles are for everyone. Think about what a puzzle's job really needs." },
        { text: "Puzzles do not need that key", isCorrect: true, why: "A puzzle's job is puzzles. Knowing where you are is a greedy key, so it stays locked." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Cost Finder",
      prompt: "An app says it costs nothing. Why check it anyway?",
      choices: [
        { text: "It might be too easy to play", isCorrect: false, why: "Easy or hard, think about how the people who made it get paid." },
        { text: "It can get paid another way", isCorrect: true, why: "Ads take your time, coin shops take coins, and some take your info. Only some truly cost nothing." },
        { text: "Apps that cost nothing are copycats", isCorrect: false, why: "Some are real, like the library's app. Think about how an app gets paid." },
        { text: "It will stop working after a day", isCorrect: false, why: "Most keep working. Think about how the people who made it get paid." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Four Eyes",
      prompt: "Why install a new app together with a grown-up?",
      choices: [
        { text: "Grown-ups can type faster than you", isCorrect: false, why: "Typing is not the point. Think about what a second pair of eyes can spot." },
        { text: "It is the only way it downloads", isCorrect: false, why: "It downloads either way. Think about what a second pair of eyes can spot." },
        { text: "Four eyes catch what two miss", isCorrect: true, why: "A grown-up can spot a wrong letter, a greedy key or a coin shop that you missed." },
        { text: "Kids are not allowed any apps", isCorrect: false, why: "Kids can have apps. Think about what a second pair of eyes can spot." },
      ],
    },
  ],

  finish: {
    title: "Crates checked!",
    line: "Every one of your five app powers is stronger now.",
    narration: {
      speaker: "adam",
      lines: [
        "[excited] Cyber Hero, you checked every one of the Raccoon's crates!",
        "You caught the copycats. You brought an app home safely. You picked the hero moves.",
        "[warmly] All five of your powers are stronger now.",
        "Go on to Week 10, or head back to your map.",
      ],
    },
  },
};
