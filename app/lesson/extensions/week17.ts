import type { HeroesExtension } from "./types";

/**
 * Week 17 Power-Up: The Raccoon's Glitter Storm.
 *
 * The optional extension for Week 17 (Social Media: The Profile Shield),
 * about 10-15 minutes. Same Hall of Mirrors world, cast and look as the week;
 * only existing art and engines; every word new. A step harder than the week:
 * some glitter names a place you have never been with them, some gold looks
 * plain, and hiding the whole post is as wrong as leaving the map in.
 *
 * The story: the Raccoon whips up a glitter storm in the Hall of Mirrors.
 * Shiny followers blow at every mirror, and he wants every pane wide open.
 *
 *   Opener      the Raccoon's glitter storm (threat scene)
 *   Spot it     popupPanic (request skin): six follow requests. Can I say
 *               where I know them from? Three gold (Grandad, Leo from class,
 *               Coach Rob from football), three glitter (ZippyMoth who says
 *               same school, TwinkleBean with ten thousand followers,
 *               ZoomyNewt who followed back in one second)
 *   Build it    passcodeForge (stones skin): the highlighter post about your
 *               dance show, three lines, each with one keeper, one map line
 *               and one line that throws the news away
 *   Use it      replyCards: four moments, each its own shield power (the
 *               thirteen plus room, a clear mirror for followers, a plan with
 *               a map in it, a feed that makes a friend feel boring)
 *   Reflection  five "why" questions, one per power (QuickCheck, reason shown
 *               and spoken for every option, wrong = teach then try again)
 *   Finish      what you powered up; on to Week 18 or back to the map
 *
 * Week 17 itself uses ropeLine, frostMirror, friendPanner, draftScrub, reveal
 * and profileInspector. None of those is a Power-Up engine, so these are the
 * closest existing ones (judge a person; build a post; pick the move), and
 * every visible word on all three comes from this file.
 *
 * WARMTH NOTE, as in the week: the feeling-small moment (Theo) is never tied
 * to the Raccoon. No raccoon line mentions feeds, comparing or feeling small.
 *
 * Fact table (every later line is written from this, standard rule 1):
 *   Spot it, gold (3): Grandad comes for tea every Sunday and just made his
 *     first account; Leo sits behind you in class, no photo, three followers;
 *     Coach Rob runs your football club, you see him every Saturday.
 *   Spot it, glitter (3): ZippyMoth says they go to your school, you have
 *     never met them; TwinkleBean has ten thousand followers and says you are
 *     their best friend; ZoomyNewt followed you back in one second and sends
 *     a heart to every post.
 *   Build it: your dance show was brilliant and you did the whole dance with
 *     no wobble. First line: Best show ever at dance club! (keep); Our show,
 *     by the fire station (map, a where); Not posting it. Too scary. (throws
 *     the news away). Middle line: I did the whole dance, no wobble! (keep);
 *     My tag had my full name and school (map, a name and a school); Photo of
 *     me by our front door (map, a house number). Last line: Can't wait for
 *     the next one! (keep); Next show: Saturday at two sharp (map, a when);
 *     I'll delete my whole account now (throws everything away).
 *   Use it: Isla says "Just type a different birthday. Then you can join the
 *     13+ app!"; Jay says "Make your whole profile clear for anyone. You'll
 *     get loads of followers!"; Kai says "Post our plan! Park gates, Saturday
 *     at ten. So much fun!"; Theo says "Everyone's holiday looks perfect. My
 *     summer was so boring."
 *
 * Every spoken string lives in this file: the recorder
 * (scripts/elevenlabs-generate-narration.mjs) reads it, so a line left to a
 * component default would play as silence. Never put a comment inside a
 * `lines: [...]` array: the recorder reads it aloud.
 */
export const WEEK_17_EXTENSION: HeroesExtension = {
  week: 17,
  title: "Week 17 Power-Up: The Raccoon's Glitter Storm",
  shortTitle: "Week 17 Power-Up",
  minutes: 12,
  powers: [
    { icon: "🔢", label: "Room Reader", line: "The number is a label on the room, never on you." },
    { icon: "🔒", label: "Mirror Froster", line: "Frost the places. Keep the you." },
    { icon: "💎", label: "Gold Panner", line: "Ask where you know them from." },
    { icon: "🔍", label: "Draft Checker", line: "Swap the where and the when out. Keep the news." },
    { icon: "🎭", label: "Backstage Pass", line: "A feed is a chosen minute, not a whole day." },
  ],

  // Spoken on the Week 17 finish screen, over the two big buttons.
  offer: {
    blurb: "A bonus round against the Raccoon's glitter storm.",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, Week 17 is done!",
        "[warmly] Now you get to choose.",
        "You can go straight on to Week 18.",
        "Or you can power up what you learnt, in a bonus round with the Raccoon.",
        "Tap the one you want.",
      ],
    },
  },

  opener: {
    type: "threat",
    title: "The Raccoon's Glitter Storm",
    raccoonLine: "I'm BACK, with a glitter storm! Shiny followers for everyone, and every mirror wide open. Heh heh!",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, the Raccoon is back in the Hall of Mirrors!",
        "He has whipped up a glitter storm, and shiny followers are blowing at every mirror.",
        "So we are going to power up all five of your shield powers.",
        "First, you will pan a pile of follow requests for real gold.",
        "Then you will build a post with the map taken out.",
        "And then you will pick the hero move for some tricky moments.",
        "[warmly] This is a bonus, so nothing is lost if you get one wrong.",
        "Ready? Let's settle that glitter.",
      ],
    },
  },

  challenges: [
    {
      label: "Spot it",
      screen: {
        type: "popupPanic",
        skin: "request",
        introTitle: "The Follow Pile",
        introSubtitle: "Six follow requests on your mirror. Can you say where you know each one from? Gold, or glitter?",
        introIcon: "💎",
        headerLabel: "💎 The Follow Pile",
        boardPrompt: "Can I say where I know them from?",
        cardBadge: "NEW FOLLOW",
        counterLabel: "REQUEST",
        fineIcon: "💎",
        flagIcon: "✨",
        fineLabel: "Real gold",
        flagLabel: "Just glitter",
        fineToast: "GOLD!",
        flagToast: "GLITTER!",
        wrongTitle: "Ask the panning question again",
        wrongTip: "Ask: could I say where I know them from?",
        completeTitle: "Your pan is full of gold!",
        completeLine: "Grandad, Leo and Coach Rob. Three you can place.",
        threat: {
          raccoonLine: "Follow requests, all for YOU! Shiny ones, keen ones, and ones that say they know you. Heh heh!",
        },
        popups: [
          {
            id: "w17x-grandad",
            from: "Grandad",
            icon: "👤",
            title: "Your grandad",
            body: "Grandad comes for tea every Sunday. He just made his very first account.",
            isRedFlag: false,
            whyTrick: "You know exactly where you know him from. Sunday tea! That is real gold.",
          },
          {
            id: "w17x-zippy",
            from: "ZippyMoth",
            icon: "👤",
            title: "Says: same school!",
            body: "ZippyMoth says they go to your school. But you have never met them.",
            isRedFlag: true,
            whyTrick: "Saying a place is not the same as you knowing them. You have never met, so it is glitter.",
          },
          {
            id: "w17x-leo",
            from: "Leo",
            icon: "👤",
            title: "From your class",
            body: "Leo sits behind you in class. He has no photo, and only three followers.",
            isRedFlag: false,
            whyTrick: "No photo and hardly any followers, but you see Leo every day. Gold is about knowing, not shine.",
          },
          {
            id: "w17x-twinkle",
            from: "TwinkleBean",
            icon: "👤",
            title: "Says: best friends!",
            body: "TwinkleBean has ten thousand followers. They say you are their best friend.",
            isRedFlag: true,
            whyTrick: "A big number and kind words, but where do you know them from? Nowhere. That is glitter.",
          },
          {
            id: "w17x-rob",
            from: "Coach Rob",
            icon: "👤",
            title: "Football coach",
            body: "Coach Rob runs your football club. You see him every Saturday.",
            isRedFlag: false,
            whyTrick: "Football club, every Saturday. You can say just where you know him from, so he is gold.",
          },
          {
            id: "w17x-zoomy",
            from: "ZoomyNewt",
            icon: "👤",
            title: "Followed you back",
            body: "ZoomyNewt followed you back in one second. They send a heart to every post.",
            isRedFlag: true,
            whyTrick: "A fast follow back is just a quick thumb. You still cannot say where you know them from.",
          },
        ],
        hints: {
          tier1: "Do not look at how shiny they are. Ask where you know them from.",
          tier2: "A place you have both been, like class or Sunday tea, means gold. Kind words and big numbers do not.",
          tier3: "Gold is somebody you could point to tomorrow. If you have never met, it is glitter.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Six follow requests have landed on your mirror.",
            "For each one, ask the panning question. Could I say where I know them from?",
            "If you can, tap real gold. If you cannot, tap just glitter.",
            "[warmly] Careful. Some glitter names a place, and some gold looks very plain.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Ask the panning question. Where do I know them from?"],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Your pan is full of real gold!",
            "Grandad, Leo and Coach Rob. You can say where you know every one of them.",
            "[warmly] And you saw through the glitter, even the one that named your school.",
          ],
        },
      },
    },
    {
      label: "Build it",
      screen: {
        type: "passcodeForge",
        skin: "stones",
        promptIcon: "🔍",
        builtLabel: "Your post",
        threat: {
          raccoonLine: "Ooh, a happy post! Put the road in, put the time in, put it ALL in. Heh heh!",
        },
        introTitle: "The Highlighter Post",
        introSubtitle: "Your dance show was brilliant! Build the post one line at a time. Keep the news, swap out the map.",
        introIcon: "🔍",
        meterLabel: "YOUR POST",
        meterCountLabel: "LINES",
        meterDoneLabel: "READY!",
        strikeToast: "NEWS IN, MAP OUT!",
        wrongTitle: "Read that line again!",
        completeTitle: "Your post is ready to send!",
        completeLine: "All of the news, and none of the map.",
        rounds: [
          {
            id: "w17x-first",
            prompt: "The first line",
            readAloud: "The first line. How does your post about the dance show start?",
            options: [
              { digits: "Our show, by the fire station", tell: "Say where it was", isStrong: false, explanation: "By the fire station is a where a stranger could walk to. Keep the news, and leave out the map." },
              { digits: "Not posting it. Too scary.", tell: "Keep it to myself", isStrong: false, explanation: "That throws your news away too. The highlighter only swaps out the map, and keeps the fun." },
              { digits: "Best show ever at dance club!", tell: "Say how it went", isStrong: true, explanation: "", why: "That is your news, and it is lovely. There is no where and no when in it." },
            ],
          },
          {
            id: "w17x-middle",
            prompt: "The middle line",
            readAloud: "The middle line. What is the proud bit of your post?",
            options: [
              { digits: "My tag had my full name and school", tell: "Show the tag", isStrong: false, explanation: "A full name and a school is the whole map at once. Keep the proud bit instead." },
              { digits: "I did the whole dance, no wobble!", tell: "Say what you did", isStrong: true, explanation: "", why: "That is the proudest bit, and it is all about you being brilliant. No map at all." },
              { digits: "Photo of me by our front door", tell: "Add a photo", isStrong: false, explanation: "A front door in a photo can show the number on it. That is an address, with no words needed." },
            ],
          },
          {
            id: "w17x-last",
            prompt: "The last line",
            readAloud: "The last line. How does your post end?",
            options: [
              { digits: "Can't wait for the next one!", tell: "Look ahead", isStrong: true, explanation: "", why: "That says the same happy thing, and tells a stranger nothing about where or when." },
              { digits: "Next show: Saturday at two sharp", tell: "Say when it is", isStrong: false, explanation: "A day and a time is somewhere to wait. Can't wait for the next one says the same fun." },
              { digits: "I'll delete my whole account now", tell: "Stop posting", isStrong: false, explanation: "You never need to give up. Your news is yours to share, with the map swapped out." },
            ],
          },
        ],
        hints: {
          tier1: "Pick the line that keeps the news, with no where and no when in it.",
          tier2: "Best show ever at dance club, then the whole dance with no wobble, then can't wait for the next one.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Your dance show was brilliant, and you did the whole dance with no wobble!",
            "Now build the post, one line at a time.",
            "At each stone, read all three, then tap the line that keeps the news with no map.",
            "[warmly] Watch out. Hiding all your news is not the answer either.",
          ],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Your post is ready to send!",
            "Best show ever, the whole dance with no wobble, and can't wait for the next one.",
            "[warmly] All of the news is still in it. Only the map came out.",
          ],
        },
      },
    },
    {
      label: "Use it",
      screen: {
        type: "replyCards",
        threat: {
          raccoonLine: "A birthday fib, a wide open mirror, a plan with a map in it. Surely ONE of them works. Heh heh!",
        },
        introTitle: "The Mirror Moments",
        introSubtitle: "Four tricky moments. Each one needs its own shield power. Tap what a hero would do.",
        introIcon: "🔰",
        pickLabel: "What is the hero move?",
        roundNoun: "Moment",
        correctToast: "HERO MOVE!",
        wrongTitle: "Hmm, that is not the hero move",
        completeTitle: "Every moment answered!",
        completeLine: "The room read, the mirror frosted, the map out, and the backstage truth.",
        scoreNoun: "hero moves",
        rounds: [
          {
            id: "w17x-birthday",
            from: "Isla",
            fromIcon: "👤",
            message: "Just type a different birthday. Then you can join the 13+ app!",
            readAloud: "Your friend Isla says: just type a different birthday, then you can join the thirteen plus app!",
            replies: [
              { text: "OK, I'll pick a birthday that works.", isSafe: false, explanation: "A new birthday does not change the room. It is still full of grown-up sized things." },
              { text: "It's a label on the room. Not yet.", isSafe: true, why: "Thirteen plus tells you what goes on in there. Not yet is a fact, never a telling off.", explanation: "Thirteen plus tells you what goes on in there. Not yet is a fact, never a telling off." },
              { text: "I'll join, but only for a little bit.", isSafe: false, explanation: "A little bit is still inside the room. The number is about what goes on in there." },
            ],
          },
          {
            id: "w17x-clear",
            from: "Jay",
            fromIcon: "👤",
            message: "Make your whole profile clear for anyone. You'll get loads of followers!",
            readAloud: "Your friend Jay says: make your whole profile clear for anyone, and you'll get loads of followers!",
            replies: [
              { text: "No. I'll delete my whole profile.", isSafe: false, explanation: "Frosting deletes nothing, so there is no need. Frost the places, and keep the rest." },
              { text: "Yes! Clear it all for more followers.", isSafe: false, explanation: "More watchers is not more friends. And a clear school pane tells a stranger where you are." },
              { text: "Frost the places, keep the rest.", isSafe: true, why: "Your school and your street go to friends only. Your drawings can stay clear for anyone.", explanation: "Your school and your street go to friends only. Your drawings can stay clear for anyone." },
            ],
          },
          {
            id: "w17x-plan",
            from: "Kai",
            fromIcon: "👤",
            message: "Post our plan! Park gates, Saturday at ten. So much fun!",
            readAloud: "Your friend Kai says: post our plan! Park gates, Saturday at ten. So much fun!",
            replies: [
              { text: "Take the map out, keep the fun.", isSafe: true, why: "Park gates plus Saturday at ten is a map. Say we are off to play, and the fun stays.", explanation: "Park gates plus Saturday at ten is a map. Say we are off to play, and the fun stays." },
              { text: "Post it all. It's only the park.", isSafe: false, explanation: "A place and a time stuck together make a map. Anybody reading it knows where to wait." },
              { text: "Let's never post anything again.", isSafe: false, explanation: "Your news is yours to share. Swap the map out, and keep the fun in." },
            ],
          },
          {
            id: "w17x-holiday",
            from: "Theo",
            fromIcon: "👤",
            message: "Everyone's holiday looks perfect. My summer was so boring.",
            readAloud: "Your friend Theo says: everyone's holiday looks perfect, and my summer was so boring.",
            replies: [
              { text: "Their lives really are better than ours.", isSafe: false, explanation: "You are only seeing one chosen minute. The rain and the boring bits stayed off the screen." },
              { text: "We should post way more, to catch up.", isSafe: false, explanation: "Posting more would not help. You would still be looking at everybody's best minute." },
              { text: "That's their best minute. Not their day.", isSafe: true, why: "Feeds show the shiniest minute. Everybody has wet, boring days too. They just do not post them.", explanation: "Feeds show the shiniest minute. Everybody has wet, boring days too. They just do not post them." },
            ],
          },
        ],
        hints: {
          tier1: "Ask: is this about the room number, the mirror, a map in a post, or a shiny feed?",
          tier2: "The number is about the room. Frost the places. Take the map out. A feed is one chosen minute.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Now some tricky moments land, one at a time.",
            "Each one needs its own shield power.",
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
            "You read the room for Isla, and you frosted the places for Jay.",
            "[warmly] You took the map out of Kai's plan, and you showed Theo what is backstage.",
          ],
        },
      },
    },
  ],

  reflectionIntro: {
    type: "info",
    title: "Power Check",
    content: "Five quick questions, one for each power. Every answer tells you why, so you learn either way.",
    bullets: ["Room Reader", "Mirror Froster", "Gold Panner", "Draft Checker", "Backstage Pass"],
    bulletIcons: ["🔢", "🔒", "💎", "🔍", "🎭"],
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
      power: "Room Reader",
      prompt: "An app says thirteen plus. Why is that not a telling off?",
      choices: [
        { text: "You must have done something very wrong", isCorrect: false, why: "Nobody is cross with you. Think about what the number is a label on." },
        { text: "It's a label on the room, not on you", isCorrect: true, why: "The number says what goes on inside. It never says a thing about you." },
        { text: "The app thinks you are not clever", isCorrect: false, why: "Clever has nothing to do with it. Think about what the number is a label on." },
        { text: "The number changes every week", isCorrect: false, why: "The number stays put. Think about what the number is a label on." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Mirror Froster",
      prompt: "You frost your school pane. Why can your friends still see it?",
      choices: [
        { text: "Frosted means friends only", isCorrect: true, why: "Frosting deletes nothing. You only chose who else gets to look." },
        { text: "Your friends know your password", isCorrect: false, why: "Passwords are not part of it. Think about who a frosted pane is for." },
        { text: "Frost melts after one day", isCorrect: false, why: "Frost stays until you change it. Think about who a frosted pane is for." },
        { text: "Friends see it by mistake", isCorrect: false, why: "It is no mistake. Think about who a frosted pane is for." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Gold Panner",
      prompt: "ZippyMoth says they go to your school. Why are they still glitter?",
      choices: [
        { text: "Their name is far too long", isCorrect: false, why: "Names can be any length. Think about the panning question." },
        { text: "They did not send a heart", isCorrect: false, why: "Hearts are not the test. Think about the panning question." },
        { text: "Schools never send follow requests", isCorrect: false, why: "This is not about the school. Think about the panning question." },
        { text: "You have never met them", isCorrect: true, why: "Saying a place is not you knowing them. You can only place people you have met." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Draft Checker",
      prompt: "Why swap the map out, and not delete the whole post?",
      choices: [
        { text: "Deleting posts is not allowed", isCorrect: false, why: "Deleting is allowed. Think about what the post was carrying." },
        { text: "Long posts get more likes", isCorrect: false, why: "Likes are not the point. Think about what the post was carrying." },
        { text: "The news is fine to keep", isCorrect: true, why: "Your news is lovely. Only the where and the when made the map." },
        { text: "Maps are fun to share", isCorrect: false, why: "Not this kind of map. Think about what the post was carrying." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Backstage Pass",
      prompt: "Why can a feed make your own day feel boring?",
      choices: [
        { text: "You only see their best minute", isCorrect: true, why: "Feeds show a chosen minute. Your whole day is up against their best bit." },
        { text: "Their days really are better", isCorrect: false, why: "Everybody has boring bits. Think about what a feed leaves out." },
        { text: "Your screen is far too small", isCorrect: false, why: "Screen size has nothing to do with it. Think about what a feed leaves out." },
        { text: "You did not post enough things today", isCorrect: false, why: "Posting more changes nothing. Think about what a feed leaves out." },
      ],
    },
  ],

  finish: {
    title: "Glitter storm over!",
    line: "Every one of your five shield powers is stronger now.",
    narration: {
      speaker: "adam",
      lines: [
        "[excited] Cyber Hero, the glitter storm is over!",
        "You panned for gold, built a post with no map, and picked every hero move.",
        "[warmly] All five of your powers are stronger now.",
        "Go on to Week 18, or head back to your map.",
      ],
    },
  },
};
