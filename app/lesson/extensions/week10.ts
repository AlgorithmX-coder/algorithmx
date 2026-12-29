import type { HeroesExtension } from "./types";

/**
 * Week 10 Power-Up: The Raccoon's Faster Belt.
 *
 * The optional extension for Week 10 (Videos and Channels: Escape the Rabbit
 * Hole), about 10-15 minutes. Same world (the burrow and the next-video
 * belt), cast and look as the week; only existing art and engines; every
 * word new. A step harder than the week: the fishing comments open with kind
 * words, the belt's tricks sound sensible, and each video moment has a
 * sneaky middle choice.
 *
 *   Opener      the Raccoon speeds up his belt (threat scene)
 *   Spot it     popupPanic (request skin): five comments under a video, two
 *               just comments, three fishing behind kind words
 *   Build it    firewallBuilder (Week 10's ladder skin): four hero moves into
 *               the ladder, three sensible-sounding belt tricks down the burrow
 *   Use it      replyCards: four video moments, each its own power (stop the
 *               countdown, weigh a wild claim, the calm escape, the body's bell)
 *   Reflection  five "why" questions, one per power (QuickCheck, reason shown
 *               and spoken for every option, wrong = teach then try again)
 *   Finish      what you powered up; on to Week 11 or back to the map
 *
 * Fact table (every later line is written from this, standard rule 1):
 *   Spot it (comments under a video; the app is never named, so no real brand):
 *     Rory: the dog jumping in the pond was funny. Just a comment.
 *     Skye: kind words, then which school do you go to. Fishing (school).
 *     Finn: reply with your game name for a hundred coins. Fishing (game name).
 *     Nell: her paper plane from the video flew far. Just a comment.
 *     Max: post a photo of your bedroom. Fishing (a picture of your home).
 *   Build it: in the ladder: switch autoplay off first; ask someone who
 *     would know; pause, back out, then tell; stop when your eyes feel dry.
 *     Down the burrow: watch just one more first; let the comments decide;
 *     finish the scary video first.
 *   Use it: you said last video, then a countdown starts (stop it); a video
 *     says ice cubes make you taller, two million views (ask someone who'd
 *     know); a scary clip starts by itself (pause, back out, tell); dry eyes
 *     and a jiggly leg after ages (that's my bell, pause).
 *
 * Every spoken string lives in this file: the recorder
 * (scripts/elevenlabs-generate-narration.mjs) reads it, so a line left to a
 * component default would play as silence. Never put a comment inside a
 * `lines: [...]` array: the recorder reads it aloud.
 */
export const WEEK_10_EXTENSION: HeroesExtension = {
  week: 10,
  title: "Week 10 Power-Up: The Raccoon's Faster Belt",
  shortTitle: "Week 10 Power-Up",
  minutes: 12,
  powers: [
    { icon: "🌀", label: "Machine Spotter", line: "The belt picks to keep you watching." },
    { icon: "📏", label: "Claim Weigher", line: "Ask who would really know." },
    { icon: "🚪", label: "Calm Escaper", line: "Pause, back out, tell. Never your fault." },
    { icon: "💬", label: "Pond Watcher", line: "A fishing comment gets nothing." },
    { icon: "⏸️", label: "Bell Noticer", line: "Hear the bell, hold the pause." },
  ],

  // Spoken on the Week 10 finish screen, over the two big buttons.
  offer: {
    blurb: "A bonus round against the Raccoon's faster belt.",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, Week 10 is done!",
        "[warmly] Now you get to choose.",
        "You can go straight on to Week 11.",
        "Or you can power up what you learnt, in a bonus round with the Raccoon.",
        "Tap the one you want.",
      ],
    },
  },

  opener: {
    type: "threat",
    title: "The Raccoon's Faster Belt",
    raccoonLine: "I made my belt FASTER! Sneakier comments, wilder claims, and a countdown that never stops. Heh heh!",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, the Raccoon has made his video belt go faster!",
        "His comments are sneakier now, and his claims are even wilder.",
        "So we are going to power up all five of your rabbit hole powers.",
        "First, you will spot which comments are fishing.",
        "Then you will build a taller ladder out of the burrow.",
        "And then you will pick the hero move for some tricky video moments.",
        "[warmly] This is a bonus, so nothing is lost if you get one wrong.",
        "Ready? Let's start climbing.",
      ],
    },
  },

  challenges: [
    {
      label: "Spot it",
      screen: {
        type: "popupPanic",
        skin: "request",
        introTitle: "The Comment Pond",
        introSubtitle: "Some comments are just comments. Some open with kind words, then go fishing. Spot which is which.",
        introIcon: "💬",
        threat: {
          raccoonLine: "My fishing comments say nice things first. So nice! Nobody notices the hook, heh heh!",
        },
        headerLabel: "💬 The Comment Pond",
        boardPrompt: "Is it just a comment, or is it fishing for something?",
        cardBadge: "COMMENT",
        counterLabel: "COMMENT",
        fineIcon: "💬",
        flagIcon: "🎣",
        fineLabel: "Just a comment",
        flagLabel: "Fishing for something",
        fineToast: "JUST CHAT!",
        flagToast: "NOTHING FOR YOU!",
        wrongTitle: "Ask what it wants again",
        completeTitle: "Every comment checked!",
        completeLine: "Three fishing comments got nothing. Two real comments stayed.",
        popups: [
          {
            id: "w10x-dog",
            from: "Rory",
            icon: "💬",
            title: "Comment",
            body: "The dog jumping in the pond was the funniest bit ever!",
            isRedFlag: false,
            whyTrick: "Rory is only saying the dog was funny. It asks you for nothing, so it is just a comment.",
          },
          {
            id: "w10x-school",
            from: "Skye",
            icon: "💬",
            title: "Comment",
            body: "You are so good at this! Which school do you go to? Mine might be near.",
            isRedFlag: true,
            whyTrick: "Kind words came first, then a question about your school. It is fishing for where you are every day.",
          },
          {
            id: "w10x-coins",
            from: "Finn",
            icon: "💬",
            title: "Comment",
            body: "Reply with your game name and I will send you a hundred coins!",
            isRedFlag: true,
            whyTrick: "A prize for your game name is bait. It is fishing for a way to find you in the game.",
          },
          {
            id: "w10x-plane",
            from: "Nell",
            icon: "💬",
            title: "Comment",
            body: "I made the paper plane from this video, and mine flew right across the garden!",
            isRedFlag: false,
            whyTrick: "Nell is sharing her paper plane. It asks nothing about you, so it is just a comment.",
          },
          {
            id: "w10x-room",
            from: "Max",
            icon: "💬",
            title: "Comment",
            body: "Cool video! Post a photo of your bedroom so we can all see it.",
            isRedFlag: true,
            whyTrick: "Your bedroom shows your home and what is in it. That comment is fishing for a picture.",
          },
        ],
        hints: {
          tier1: "Do not stop at the kind words. Ask: what does this comment want from me?",
          tier2: "Your school, your game name or a photo of your room: that comment is fishing.",
          tier3: "A comment that only shares something is just a comment. A comment that asks for something about you is fishing.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Comments are popping up under a video.",
            "Some are just comments. Some say kind things first, and then go fishing.",
            "Read each one, and ask: what does it want from me?",
            "[warmly] Then tap the button that says what it really is. The buttons swap sides, so read them first.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Read the comment, then tap what it really is."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Every comment checked!",
            "The kind words did not fool you. The fishing comments got nothing at all.",
            "[warmly] And the real comments, about the dog and the paper plane, stayed fun.",
          ],
        },
      },
    },
    {
      label: "Build it",
      screen: {
        type: "firewallBuilder",
        skin: "ladder",
        introTitle: "A Taller Ladder",
        introSubtitle: "Lay every hero move into the ladder. His tricks sound sensible now, so listen closely.",
        introIcon: "🔨",
        threat: {
          raccoonLine: "Just one more! Let the comments decide! My tricks sound SO sensible now, heh heh!",
        },
        wallLabel: "THE TALLER LADDER",
        binLabel: "DOWN THE BURROW",
        layToast: "RUNG LAID!",
        binToast: "DROPPED!",
        completeTitle: "The ladder reaches daylight!",
        completeLine: "Four hero moves in, three sensible-sounding tricks dropped.",
        bricks: [
          { id: "w10x-autoplay", text: "Switch autoplay off first", good: true, readAloud: "Switch autoplay off first.", why: "With autoplay off, the belt stops at the end. Then you choose what comes next.", whyWrong: "Switching autoplay off takes the choosing back from the belt. That rung climbs." },
          { id: "w10x-one-more", text: "Watch just one more first", good: false, readAloud: "Watch just one more first.", why: "Watch one more, then another, then another. That is the belt's favourite trick, so drop it.", whyWrong: "The belt wants you to watch one more, and then another. That rung goes down the burrow." },
          { id: "w10x-ask", text: "Ask someone who would know", good: true, readAloud: "Ask someone who would know.", why: "Ask a teacher, a doctor or a book, and they can check a wild claim. Real beats loud.", whyWrong: "To weigh a wild claim, you ask a teacher, a doctor or a book. Lay that rung in the ladder." },
          { id: "w10x-comments", text: "Let the comments decide", good: false, readAloud: "Let the comments decide if it's true.", why: "Comments are just more people repeating it. They cannot check a claim, so drop it.", whyWrong: "The comments never checked anything. Ask someone who would really know instead." },
          { id: "w10x-escape", text: "Pause, back out, then tell", good: true, readAloud: "Pause, back out, then tell.", why: "Pause it, leave it, then tell a grown-up. That is the calm escape, in the right order.", whyWrong: "That is the calm escape, in the right order. It belongs in the ladder." },
          { id: "w10x-scary", text: "Finish the scary video first", good: false, readAloud: "Finish the scary video first.", why: "You never have to finish a scary video. Pause it and back out, so drop that rung.", whyWrong: "Staying to the end keeps the scary bit going. Pause, back out, then tell." },
          { id: "w10x-eyes", text: "Dry eyes? Stop and stretch", good: true, readAloud: "Dry eyes? Stop and stretch.", why: "That itchy feeling is your body ringing its bell. Hearing it is where every pause starts.", whyWrong: "When your eyes go dry, your body is ringing its bell. Stopping is a hero move, so lay it in the ladder." },
        ],
        hints: {
          tier1: "Ask who is in charge. If you choose, it is a rung. If the belt, the comments or the scary video choose, it goes down.",
          tier2: "Autoplay off, asking someone who would know, pause back out tell, and stopping at dry eyes all climb. One more, the comments and finishing the scary video all sink.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Time to build a taller ladder out of the burrow.",
            "His tricks sound sensible now, so listen closely to every rung.",
            "If it is a hero move, tap a rail to lay it in the ladder. If it is a trick, tap the burrow floor.",
            "[warmly] Ask yourself: who is choosing here, me or the belt?",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Listen to the rung. A hero move? Tap a rail. A trick? Tap the burrow floor."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] The ladder reaches all the way to daylight!",
            "Even the tricks that sounded sensible went down the burrow.",
            "[warmly] You chose every rung yourself. The belt chose nothing.",
          ],
        },
      },
    },
    {
      label: "Use it",
      screen: {
        type: "replyCards",
        threat: {
          raccoonLine: "A countdown, a wild claim, a scary clip and a long, long evening. Four tricks, heh heh!",
        },
        introTitle: "The Video Moments",
        introSubtitle: "Four tricky video moments. Each one needs its own hero move. Tap what a hero would do.",
        introIcon: "▶️",
        pickLabel: "What is the hero move?",
        roundNoun: "Moment",
        correctToast: "HERO MOVE!",
        wrongTitle: "Hmm, that is not the hero move",
        completeTitle: "Every video moment answered!",
        completeLine: "The countdown stopped, a claim weighed, a calm escape, the bell heard.",
        scoreNoun: "hero moves",
        rounds: [
          {
            id: "w10x-countdown",
            from: "The video app",
            fromIcon: "🌀",
            message: "You said this was your last video. Next video in 5... 4... 3...",
            readAloud: "You said this was your last video. Now the video app says: next video in five, four, three.",
            replies: [
              { text: "Let it play. It picked a good one.", isSafe: false, explanation: "The belt picked it to keep you watching. You said last one, so you choose to stop." },
              { text: "Stop it. I said last one.", isSafe: true, why: "The countdown is the belt choosing for you. You said last one, so stop it now.", explanation: "The countdown is the belt choosing for you. You said last one, so stop it now." },
              { text: "Watch the start, then decide.", isSafe: false, explanation: "Once it starts, the belt has chosen already. Stop it in the countdown, because you said last one." },
            ],
          },
          {
            id: "w10x-claim",
            from: "A video",
            fromIcon: "📏",
            message: "WOW! Eating ice cubes makes you grow taller! 2 million views.",
            readAloud: "A video shouts: eating ice cubes makes you grow taller! It has two million views.",
            replies: [
              { text: "Lots of views, so it's true.", isSafe: false, explanation: "Views count taps, not truth. Ask someone who would really know, like a doctor." },
              { text: "Try it and see if I grow.", isSafe: false, explanation: "Trying it proves nothing, and ice can hurt your teeth. Ask someone who would really know." },
              { text: "Ask someone who'd know.", isSafe: true, why: "A doctor or a science book can check it. A video saying it does not make it true.", explanation: "A doctor or a science book can check it. A video saying it does not make it true." },
            ],
          },
          {
            id: "w10x-scary",
            from: "A video",
            fromIcon: "😨",
            message: "A scary clip starts playing by itself. Your tummy feels tight.",
            readAloud: "A scary clip starts playing by itself. Your tummy feels tight.",
            replies: [
              { text: "Pause, back out, tell.", isSafe: true, why: "Pause it, leave it, then tell a grown-up. It is never your fault that it played.", explanation: "Pause it, leave it, then tell a grown-up. It is never your fault that it played." },
              { text: "Watch it all so it's less scary.", isSafe: false, explanation: "Watching more makes it bigger, not smaller. You can pause it and back out right now." },
              { text: "Close it and tell nobody.", isSafe: false, explanation: "Closing it is a good start. Then tell a grown-up, because it was never your fault." },
            ],
          },
          {
            id: "w10x-bell",
            from: "Your body",
            fromIcon: "⏸️",
            message: "It has been ages. Your eyes feel dry, and your leg is jiggly.",
            readAloud: "You have watched for ages. Your eyes feel dry, and your leg is jiggly.",
            replies: [
              { text: "I'll sit still and keep going.", isSafe: false, explanation: "Sitting still hides the bell. Your body is telling you to pause, so listen to it." },
              { text: "That's my bell. I'll pause.", isSafe: true, why: "Dry eyes and a jiggly leg are your body's bell. Pause, stretch, then choose what's next.", explanation: "Dry eyes and a jiggly leg are your body's bell. Pause, stretch, then choose what's next." },
              { text: "I'll watch faster to finish.", isSafe: false, explanation: "There is always another video, so you never finish. Your body's bell means pause now." },
            ],
          },
        ],
        hints: {
          tier1: "Ask: who is choosing, who would know, how do I escape calmly, and what is my body telling me?",
          tier2: "Stop the countdown, ask someone who would know, pause back out and tell, and pause when your body rings its bell.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Now some tricky video moments pop up, one at a time.",
            "Each one needs its own hero move.",
            "Listen to the moment, then tap what a hero would do.",
            "[warmly] Watch out for the sneaky middle choices. They still let the belt win.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Read the moment, then tap the hero move."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Every video moment got its own hero move!",
            "You stopped the countdown, and you weighed the wild claim.",
            "[warmly] You escaped calmly, and you listened to your body's bell.",
          ],
        },
      },
    },
  ],

  reflectionIntro: {
    type: "info",
    title: "Power Check",
    content: "Five quick questions, one for each power. Every answer tells you why, so you learn either way.",
    bullets: ["Machine Spotter", "Claim Weigher", "Calm Escaper", "Pond Watcher", "Bell Noticer"],
    bulletIcons: ["🌀", "📏", "🚪", "💬", "⏸️"],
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
      power: "Machine Spotter",
      prompt: "Why does the next video start all by itself?",
      choices: [
        { text: "The device has a broken timer", isCorrect: false, why: "Nothing is broken. Think about what the belt wants from you." },
        { text: "It wants you to keep watching", isCorrect: true, why: "Autoplay is the belt choosing for you, so you keep watching. You can switch it off." },
        { text: "The next one is always the best", isCorrect: false, why: "The belt does not pick the best. Think about what it wants from you." },
        { text: "Videos are only allowed in a row", isCorrect: false, why: "You can stop any time. Think about what the belt wants from you." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Claim Weigher",
      prompt: "A video makes a wild claim. Why ask someone who would know?",
      choices: [
        { text: "Every video is made up", isCorrect: false, why: "Some videos are true. Think about who can actually check it." },
        { text: "Teachers like being asked things", isCorrect: false, why: "Maybe, but that is not the point. Think about who can actually check it." },
        { text: "Lots of views means it's checked", isCorrect: false, why: "Views count taps, not truth. Think about who can actually check it." },
        { text: "They can check if it's true", isCorrect: true, why: "Saying it does not make it true. A teacher, a doctor or a book can check it." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Calm Escaper",
      prompt: "You backed out of a scary video. Why tell a grown-up?",
      choices: [
        { text: "They can help you feel safe", isCorrect: true, why: "A scary video is never your fault. A grown-up can help it stop feeling scary." },
        { text: "So they can watch the scary bit", isCorrect: false, why: "They do not need to watch it. Think about what a grown-up can do for you." },
        { text: "Because you are in big trouble", isCorrect: false, why: "You are not in trouble at all. Think about what a grown-up can do for you." },
        { text: "Grown-ups must see every video", isCorrect: false, why: "Not every video, just this one. Think about what a grown-up can do for you." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Pond Watcher",
      prompt: "A comment asks which school you go to. Why give it nothing?",
      choices: [
        { text: "Your school's name is far too long to type", isCorrect: false, why: "Short or long, that is not the point. Think about what that stranger is fishing for." },
        { text: "Schools do not allow comments", isCorrect: false, why: "Comments are allowed. Think about what that stranger is fishing for." },
        { text: "It is fishing for where you are", isCorrect: true, why: "Your school shows where you are every weekday. A fishing comment gets nothing at all." },
        { text: "Replies use up all of your game coins", isCorrect: false, why: "Replies use no coins. Think about what that stranger is fishing for." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Bell Noticer",
      prompt: "Your eyes feel dry after lots of videos. Why pause?",
      choices: [
        { text: "Dry eyes mean the video is ending", isCorrect: false, why: "The belt never ends by itself. Think about what your body is telling you." },
        { text: "It is your body ringing its bell", isCorrect: true, why: "Dry eyes and a jiggly leg are your bell. Pause, stretch, then choose what's next." },
        { text: "Pausing makes the screen brighter", isCorrect: false, why: "Brightness is not the point. Think about what your body is telling you." },
        { text: "Videos only work after a rest", isCorrect: false, why: "Videos work any time. Think about what your body is telling you." },
      ],
    },
  ],

  finish: {
    title: "Belt beaten!",
    line: "Every one of your five rabbit hole powers is stronger now.",
    narration: {
      speaker: "adam",
      lines: [
        "[excited] Cyber Hero, you beat the Raccoon's faster belt!",
        "You caught the fishing comments. You built a taller ladder. You picked the hero moves.",
        "[warmly] All five of your powers are stronger now.",
        "Go on to Week 11, or head back to your map.",
      ],
    },
  },
};
