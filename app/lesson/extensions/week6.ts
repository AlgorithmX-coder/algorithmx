import type { HeroesExtension } from "./types";

/**
 * Week 6 Power-Up: The Raccoon in Team Colours.
 *
 * The optional extension for Week 6 (Gaming Safety: Defend Your Game Zone),
 * about 10-15 minutes. Same world, cast and look as the week; only existing
 * art and engines; every word new. A step harder than the week: the Raccoon
 * now dresses in your team's colours, so his asks come from someone who looks
 * like a teammate; one lobby invite hides only ONE nosy ask next to a fair
 * one; and the settings card offers a sneaky middle choice ("friends of
 * friends").
 *
 *   Opener      the Raccoon's new disguise (threat scene)
 *   Spot it     requestInspector (Week 6's own Download Dock engine): four
 *               lobby offers, two traps and two fine. One trap asks for a
 *               rematch AND your school
 *   Build it    passcodeForge (stones skin): set up a new game with a
 *               grown-up, one setting at a time: who can join, the name on
 *               screen, who can hear your mic
 *   Use it      replyCards: four lobby moments, each its own hero move (game
 *               talk only, stay with the guards, report block tell, close the
 *               trap)
 *   Reflection  five "why" questions, one per power (QuickCheck, reason shown
 *               and spoken for every option, wrong = teach then try again)
 *   Finish      what you powered up; on to Week 7 or back to the map
 *
 * Fact table (every later line is written from this, standard rule 1):
 *   Spot it: Team Helper Tool (trap): made by a player in your team colours,
 *     not the game company; wants your game login and a download from
 *     outside the game. Party Chat (fine): PixelPanda42, a friend you know,
 *     invites you to the party chat inside the same game. Rematch Invite
 *     (trap, ONE nosy ask): a player from tonight's match wants a rematch
 *     tomorrow and your school. Season Pack (fine): the real game's own shop;
 *     it only needs a grown-up's OK.
 *   Build it: who can join (friends only; friends of friends and anyone in
 *     the world are the traps); name on screen (a hero name like NovaFox;
 *     your first name and your name and age are the traps); mic (friends
 *     only; everyone in the lobby and everyone in big matches are the traps).
 *   Use it: Blaze_77 asks your age and your town; NightOwl says the chat is
 *     slow and asks you onto SnapTalk; MegaGrump calls you useless and says
 *     he will keep following you; SkinKing offers a mod that unlocks every
 *     skin if you type your login.
 *
 * Copy note: the house test bans the word for "costs nothing", so the trap
 * offers say "every skin unlocked" instead.
 *
 * Every spoken string lives in this file: the recorder
 * (scripts/elevenlabs-generate-narration.mjs) reads it, so a line left to a
 * component default would play as silence. Never put a comment inside a
 * `lines: [...]` array: the recorder reads it aloud.
 */
export const WEEK_6_EXTENSION: HeroesExtension = {
  week: 6,
  title: "Week 6 Power-Up: The Raccoon in Team Colours",
  shortTitle: "Week 6 Power-Up",
  minutes: 12,
  powers: [
    { icon: "🎮", label: "Chat Fixer", line: "Game talk in. Real-life info stays out." },
    { icon: "⚙️", label: "Lobby Lock", line: "Friends only, a hero name, a friends-only mic." },
    { icon: "🚫", label: "Stay With the Guards", line: "Another app leaves the guards behind." },
    { icon: "🔔", label: "Power Buttons", line: "Report first, then block, then tell." },
    { icon: "🪤", label: "Trap Closer", line: "Real games sell inside the game. Grown-up check first." },
  ],

  // Spoken on the Week 6 finish screen, over the two big buttons.
  offer: {
    blurb: "A bonus round against the Raccoon in team colours.",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, Week 6 is done!",
        "[warmly] Now you get to choose.",
        "You can go straight on to Week 7.",
        "Or you can power up what you learnt, in a bonus round with the Raccoon.",
        "Tap the one you want.",
      ],
    },
  },

  opener: {
    type: "threat",
    title: "The Raccoon in Team Colours",
    raccoonLine: "I'm BACK, and I'm wearing your team colours! Now I look like a teammate, so nobody checks what I ask. Heh heh!",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, the Raccoon is back in the game zone!",
        "This time he is dressed in your team colours, so he looks like one of the team.",
        "So we are going to power up all five of your game zone powers.",
        "First, you will inspect some lobby offers, and spot the traps.",
        "Then you will set up a new game, one setting at a time.",
        "And then you will pick the hero move for some tricky lobby moments.",
        "[warmly] This is a bonus, so nothing is lost if you get one wrong.",
        "Ready? Let's check under those team colours.",
      ],
    },
  },

  challenges: [
    {
      label: "Spot it",
      screen: {
        type: "requestInspector",
        badgeLabel: "LOBBY OFFER",
        introTitle: "The Lobby Inspector",
        introSubtitle: "Offers pop up in your lobby. Inspect every clue, then decide: fine to play, or a trap to close?",
        introIcon: "🔍",
        fairLabel: "Fine: stay and play",
        nosyLabel: "Trap: close it",
        threat: {
          raccoonLine: "Team colours, a friendly offer, and ONE sneaky ask at the end. Nobody reads that far, heh heh!",
        },
        requests: [
          {
            id: "w6x-helper",
            appName: "Team Helper Tool",
            appIcon: "🎮",
            tagline: "Made for YOUR team! Aim better in every match.",
            asksFor: ["Your game login", "Download it from our page"],
            isNosy: true,
            zones: [
              { id: "who", label: "Who made it?", note: "A player in your team colours. Not the real game company.", isRedFlag: true },
              { id: "want", label: "What does it want?", note: "Your game login, and a download from outside the game.", isRedFlag: true },
              { id: "need", label: "Would the real game do this?", note: "No. Real games sell their stuff inside the game.", isRedFlag: true },
              { id: "happens", label: "If I say yes?", note: "Your account could be stolen, and the computer could get sick.", isRedFlag: true },
            ],
            verdictNote: "Team colours do not make it safe. It wants your login and a download from outside the game. Trap!",
            why: "A tool from outside the game that wants your login is a trap, whoever made it. Close it and tell a grown-up.",
            nudge: "It looks like your team made it. But what is it really asking for?",
          },
          {
            id: "w6x-party",
            appName: "Party Chat",
            appIcon: "🎮",
            tagline: "PixelPanda42 invites you to the party chat.",
            asksFor: ["Join the party chat in this game"],
            isNosy: false,
            zones: [
              { id: "who", label: "Who's asking?", note: "PixelPanda42, a friend you know from real life.", isRedFlag: false },
              { id: "want", label: "What do they want?", note: "To plan the next match in the party chat.", isRedFlag: false },
              { id: "need", label: "Are the guards still there?", note: "Yes. Party chat is inside the same game, with report and block.", isRedFlag: false },
              { id: "happens", label: "If I say yes?", note: "You plan the match with your team. Nothing private leaves the game.", isRedFlag: false },
            ],
            verdictNote: "A real friend, inside the same game, with every guard still there. Fine to play.",
            why: "Party chat is inside the same game, and every guard comes with you. Stay and play.",
            nudge: "PixelPanda42 is someone you know, and the chat stays inside the game. Is anything missing?",
          },
          {
            id: "w6x-rematch",
            appName: "Rematch Invite",
            appIcon: "🎮",
            tagline: "gg! Same time tomorrow?",
            asksFor: ["A rematch tomorrow", "Your school"],
            isNosy: true,
            zones: [
              { id: "who", label: "Who's asking?", note: "A player from tonight's match, wearing your team colours.", isRedFlag: false },
              { id: "want", label: "What do they want?", note: "A rematch tomorrow, and the name of your school.", isRedFlag: true },
              { id: "need", label: "Do they NEED it?", note: "A rematch needs nothing but the game. Your school is real-life info.", isRedFlag: true },
              { id: "happens", label: "If I say yes?", note: "A stranger would know where you are every weekday.", isRedFlag: true },
            ],
            verdictNote: "A rematch is fine, but your school is real-life info. One nosy ask is enough. Trap!",
            why: "The rematch part was fine, but no game needs your school. One nosy ask makes it a trap.",
            nudge: "So think. A rematch sounds fun, but does a game need everything it asks for?",
          },
          {
            id: "w6x-season",
            appName: "Season Pack",
            appIcon: "🎮",
            tagline: "New maps for the new season, in the game's own shop.",
            asksFor: ["A grown-up to say OK"],
            isNosy: false,
            zones: [
              { id: "who", label: "Who made it?", note: "The real game company, inside the game's own shop.", isRedFlag: false },
              { id: "want", label: "What does it want?", note: "Just a grown-up's OK. No login on a strange page.", isRedFlag: false },
              { id: "need", label: "Would the real game do this?", note: "Yes. This is the real game, selling its stuff the proper way.", isRedFlag: false },
              { id: "happens", label: "If I say yes?", note: "With a grown-up's OK, the new maps appear in your game.", isRedFlag: false },
            ],
            verdictNote: "Sold in the game's own shop, with only a grown-up's OK. That is the safe way to get new stuff.",
            why: "It is inside the real game, and it only needs a grown-up's OK. Fine to play.",
            nudge: "It comes from inside the real game, and a grown-up says OK. Does that sound like a trap?",
          },
        ],
        hints: {
          tier1: "Check every ask. Does a game really need it, and is it inside the real game?",
          tier2: "A login, a download from outside, or real-life info like your school means a trap. Inside the game with a grown-up's OK is fine.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Offers are popping up in your lobby, some from players in team colours.",
            "Tap all four magnifying glasses on each one.",
            "Then decide. Is it fine to stay and play, or a trap to close?",
            "[warmly] Read to the very end. One sneaky ask is enough to make a trap.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Tap every magnifying glass, then make your call."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Every offer inspected!",
            "You closed the helper tool and the rematch with one nosy ask.",
            "[warmly] And you said yes to the party chat and the real shop.",
          ],
        },
      },
    },
    {
      label: "Build it",
      screen: {
        type: "passcodeForge",
        skin: "stones",
        promptIcon: "⚙️",
        builtLabel: "Your settings",
        threat: {
          raccoonLine: "A brand new game, with every door wide open! Most people never even look at the settings, heh heh!",
        },
        introTitle: "The Lobby Lock",
        introSubtitle: "You and your grown-up are setting up a new game. Pick the safest choice for each setting.",
        introIcon: "⚙️",
        meterLabel: "SETTINGS LOCKED",
        meterCountLabel: "SET",
        meterDoneLabel: "LOBBY LOCKED!",
        strikeToast: "LOCKED IN!",
        wrongTitle: "That leaves a door open!",
        completeTitle: "Your lobby is locked!",
        completeLine: "Friends only. A hero name. A friends-only mic.",
        rounds: [
          {
            id: "w6x-join",
            prompt: "Who can join",
            readAloud: "The first setting. Who can join your game?",
            options: [
              { digits: "Friends of friends", tell: "People your friends know", isStrong: false, explanation: "Friends of friends could be people you have never met. Only people you know should join." },
              { digits: "Anyone in the world", tell: "Every player online", isStrong: false, explanation: "If anyone in the world can join, any stranger can walk into your lobby. Lock it to friends only." },
              { digits: "Friends only", tell: "People you know", isStrong: true, explanation: "", why: "Friends only means only people you actually know can join. That is the lock on the door." },
            ],
          },
          {
            id: "w6x-name",
            prompt: "Your name on screen",
            readAloud: "The next setting. What name do other players see?",
            options: [
              { digits: "A hero name", tell: "Like NovaFox", isStrong: true, explanation: "", why: "A hero name keeps your real name hidden. Players see NovaFox, not you." },
              { digits: "Your first name", tell: "Like Sam", isStrong: false, explanation: "Your first name is real-life info. A hero name keeps it hidden." },
              { digits: "Your name and age", tell: "Like Sam, 9", isStrong: false, explanation: "Your name and your age are two real-life clues. Pick a hero name instead." },
            ],
          },
          {
            id: "w6x-mic",
            prompt: "Who can hear your mic",
            readAloud: "The last setting. Who can hear you on the mic?",
            options: [
              { digits: "Everyone in the lobby", tell: "Every player there", isStrong: false, explanation: "Everyone in the lobby includes strangers. A friends-only mic means strangers cannot hear you." },
              { digits: "Friends only", tell: "People you know", isStrong: true, explanation: "", why: "A friends-only mic means strangers cannot even hear your voice." },
              { digits: "Everyone, in big matches", tell: "Only sometimes", isStrong: false, explanation: "Big matches are full of strangers too. Keep the mic for friends only." },
            ],
          },
        ],
        hints: {
          tier1: "Pick the choice that keeps strangers out.",
          tier2: "Friends only to join, a hero name on screen, and a friends-only mic.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "You and your grown-up are setting up a brand new game.",
            "There are three settings to choose, one at a time.",
            "Read all three choices, then tap the one that keeps strangers out.",
            "[warmly] Watch out for the sneaky middle choices. They still leave a door open.",
          ],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Your lobby is locked!",
            "Friends only to join, a hero name on screen, and a friends-only mic.",
            "[warmly] Set them once with a grown-up, and they guard every game after.",
          ],
        },
      },
    },
    {
      label: "Use it",
      screen: {
        type: "replyCards",
        threat: {
          raccoonLine: "A question here, an invite there, a nasty message, a shiny mod. Four tricks, and only one of you, heh heh!",
        },
        introTitle: "The Lobby Moves",
        introSubtitle: "Four tricky lobby moments. Each one needs its own hero move. Tap what a hero would do.",
        introIcon: "🎮",
        pickLabel: "What is the hero move?",
        roundNoun: "Moment",
        correctToast: "HERO MOVE!",
        wrongTitle: "Hmm, that is not the hero move",
        completeTitle: "Every lobby moment answered!",
        completeLine: "Game talk, guards, power buttons, and traps closed.",
        scoreNoun: "hero moves",
        rounds: [
          {
            id: "w6x-age",
            from: "Blaze_77",
            fromIcon: "🎮",
            message: "Nice shot! How old are you? Which town do you live in?",
            readAloud: "A player in team colours says: nice shot! How old are you, and which town do you live in?",
            replies: [
              { text: "I'm 9, and I live near the park.", isSafe: false, explanation: "Your age and where you live are real-life info. Game talk only, even with a teammate." },
              { text: "Thanks! Let's just talk about the game.", isSafe: true, why: "Thanks for the nice shot, and nothing about the real you. Game talk only.", explanation: "Thanks for the nice shot, and nothing about the real you. Game talk only." },
              { text: "Just my town, that's fine.", isSafe: false, explanation: "Your town is real-life info too. Keep it out of game chat." },
            ],
          },
          {
            id: "w6x-move",
            from: "NightOwl",
            fromIcon: "💬",
            message: "This chat is so slow. Add me on SnapTalk and we can talk properly.",
            readAloud: "A player says: this chat is so slow, add me on SnapTalk and we can talk properly.",
            replies: [
              { text: "OK, just for a little bit.", isSafe: false, explanation: "Even a little bit on SnapTalk leaves the report button and your grown-ups behind." },
              { text: "Send me your SnapTalk name.", isSafe: false, explanation: "Swapping names still moves you to SnapTalk, where the guards cannot see. Stay here." },
              { text: "No thanks, I'm staying here.", isSafe: true, why: "Game chat has the guards. A real gaming friend is happy to stay right here.", explanation: "Game chat has the guards. A real gaming friend is happy to stay right here." },
            ],
          },
          {
            id: "w6x-grump",
            from: "MegaGrump",
            fromIcon: "🎮",
            message: "You're useless. Quit the game, or I'll keep following you.",
            readAloud: "A player says: you're useless, quit the game, or I'll keep following you.",
            replies: [
              { text: "Report, block, then tell a grown-up.", isSafe: true, why: "Report calls the game's guards, block makes him vanish, and a grown-up knows. Report, block, tell.", explanation: "Report calls the game's guards, block makes him vanish, and a grown-up knows. Report, block, tell." },
              { text: "Call him a worse name back.", isSafe: false, explanation: "A worse name back makes it bigger. Use the power buttons instead." },
              { text: "Just block him, and keep it secret.", isSafe: false, explanation: "Blocking is good, but report first so the guards know. Then tell a grown-up." },
            ],
          },
          {
            id: "w6x-mod",
            from: "SkinKing",
            fromIcon: "🎮",
            message: "Want every skin unlocked? Download my mod and type your login.",
            readAloud: "A player says: want every skin unlocked? Download my mod and type your login.",
            replies: [
              { text: "Download it, but skip the login.", isSafe: false, explanation: "A download from outside the game can hide a nasty surprise, login or not. Grown-up check first." },
              { text: "Close it, and ask a grown-up.", isSafe: true, why: "Real games sell their stuff inside the game. A mod that wants your login is a trap.", explanation: "Real games sell their stuff inside the game. A mod that wants your login is a trap." },
              { text: "Try it, the mod looks cool.", isSafe: false, explanation: "Looking cool is how the trap works. It wants your login. Close it and ask a grown-up." },
            ],
          },
        ],
        hints: {
          tier1: "Ask: is this a question about the real me, a move away from the guards, a bully, or a trap?",
          tier2: "Real-life question: game talk only. Another app: stay here. Bully: report, block, tell. Mod: close it, ask a grown-up.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Now some tricky lobby moments land, one at a time.",
            "Each one needs its own hero move.",
            "Listen to the moment, then tap what a hero would do.",
            "[warmly] Some of them come from players in team colours. Check them all the same.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Read the moment, then tap the hero move."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Every lobby moment got its own hero move!",
            "You kept to game talk, and you stayed with the guards.",
            "[warmly] You used the power buttons, and you closed the mod trap.",
          ],
        },
      },
    },
  ],

  reflectionIntro: {
    type: "info",
    title: "Power Check",
    content: "Five quick questions, one for each power. Every answer tells you why, so you learn either way.",
    bullets: ["Chat Fixer", "Lobby Lock", "Stay With the Guards", "Power Buttons", "Trap Closer"],
    bulletIcons: ["🎮", "⚙️", "🚫", "🔔", "🪤"],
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
      power: "Chat Fixer",
      prompt: "Why does the name of your school stay out of game chat?",
      choices: [
        { text: "School is boring to talk about", isCorrect: false, why: "Boring or not, think about what a school name tells a stranger." },
        { text: "Game chat cannot fit long names", isCorrect: false, why: "Long or short, think about what a school name tells a stranger." },
        { text: "It tells a stranger where you are", isCorrect: true, why: "Your school shows where you are every weekday. That is real-life info, so it stays out." },
        { text: "Teachers might read the game chat", isCorrect: false, why: "It is not about teachers. Think about who else is in a lobby." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Lobby Lock",
      prompt: "Why is friends only safer than friends of friends?",
      choices: [
        { text: "You know everyone who can join", isCorrect: true, why: "Friends of friends could be strangers to you. Friends only means you know everyone in the lobby." },
        { text: "It makes the game run faster", isCorrect: false, why: "Speed is not the point. Think about who can walk into your lobby." },
        { text: "Friends of friends are always mean", isCorrect: false, why: "They might be lovely. But you have never met them, so think about who you really know." },
        { text: "It gives you more players to beat", isCorrect: false, why: "Friends only means fewer players, not more. Think about who you really know." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Stay With the Guards",
      prompt: "A player wants to chat on another app. Why is that a red flag?",
      choices: [
        { text: "Their app might be far too slow", isCorrect: false, why: "Slow or fast, think about what gets left behind when you move." },
        { text: "You will miss the next match", isCorrect: false, why: "Missing a match is not the problem. Think about what gets left behind." },
        { text: "Other apps have no chat at all", isCorrect: false, why: "Other apps do have chat. Think about who can see you over there." },
        { text: "The guards cannot see you there", isCorrect: true, why: "Report, block and your grown-ups stay in the game. Over there, nobody is watching out for you." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Power Buttons",
      prompt: "Why do you report a nasty player before you block them?",
      choices: [
        { text: "Blocking first is against the rules", isCorrect: false, why: "It is not about rules. Think about who hears about it when you report." },
        { text: "Report tells the guards to check them", isCorrect: true, why: "Report calls the game's guards, so they can stop him for everyone. Then block, then tell." },
        { text: "Reporting makes them say sorry", isCorrect: false, why: "Sorry is not the point. Think about who hears about it when you report." },
        { text: "Blocking only works on a weekend", isCorrect: false, why: "Blocking works any day. Think about who hears about it when you report." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Trap Closer",
      prompt: "Why could a mod from outside the real game be a trap?",
      choices: [
        { text: "Mods always make games look worse", isCorrect: false, why: "Looks are not the problem. Think about what could be hiding inside it." },
        { text: "Downloads take too long to finish", isCorrect: false, why: "Fast or slow, think about what could be hiding inside it." },
        { text: "It can hide a nasty surprise", isCorrect: true, why: "Some steal accounts, and some make the computer sick. Real games sell inside the game." },
        { text: "Only grown-ups are allowed mods", isCorrect: false, why: "It is not about who is allowed. Think about what could be hiding inside it." },
      ],
    },
  ],

  finish: {
    title: "Team colours off!",
    line: "Every one of your five game zone powers is stronger now.",
    narration: {
      speaker: "adam",
      lines: [
        "[excited] Cyber Hero, the Raccoon's team colours are off!",
        "You spotted the traps, locked your lobby, and picked the hero moves.",
        "[warmly] All five of your powers are stronger now.",
        "Go on to Week 7, or head back to your map.",
      ],
    },
  },
};
