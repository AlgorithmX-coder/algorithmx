import type { HeroesExtension } from "./types";

/**
 * Week 3 Power-Up: The Raccoon's Costume Box.
 *
 * The optional extension for Week 3 (Stranger Danger: Friend or Foe?), about
 * 10-15 minutes. Same world, cast and look as the week; only existing art and
 * the week's own engines; every word new. A step harder than the week: the
 * fakes use kind words and look busy (300 friends), the red flags hide inside
 * friendly messages instead of saying "don't tell your parents" out loud, and
 * the chat turns slowly, one small ask at a time.
 *
 * The story: the Raccoon has a box of new costumes. Nicer words, fewer
 * obvious clues. The child checks profiles, tunes their red-flag radar, then
 * uses every power in one slow, friendly chat.
 *
 *   Opener      the Raccoon's costume box (threat scene)
 *   Spot it     clueStamper (Week 3's Clue Stamper): four profiles, the
 *               sneaky clues hiding behind kind words and a big friends count
 *   Build it    popupPanic, request skin (Week 3's Red-Flag Requests): seven
 *               asks, four red flags dressed up as friendly chat
 *   Use it      chatSimulator (Week 3's Uh-Oh Chat): a friendly chat that
 *               asks to move apps, asks for a photo, then a secret meet-up
 *   Reflection  five "why" questions, one per power (QuickCheck, reason shown
 *               and spoken for every option, wrong = teach then try again)
 *   Finish      what you powered up; on to Week 4 or back to the map
 *
 * Fact table (every later line is written from this, standard rule 1):
 *   Profiles (4, one real):
 *     MoonRider_Kit: joined last night; 300 friends, none you know; says
 *       "love your castle build!"; asks nothing private. Two sneaky: fake.
 *     Doodle_Priya: joined 2 years ago; kids from your class; says "see you
 *       at art club!"; asks nothing private. None sneaky: real friend.
 *     SunnyPaws_Tom: joined 3 years ago; kids from football; says "we're
 *       basically twins!"; asks to chat on another app. Two sneaky: fake.
 *     CloudKicker_Jo: joined 4 days ago; none you know; says "nice to meet
 *       you!"; asks when you walk home. Three sneaky: fake.
 *   Asks (7): Comet_Rae asks how to pass the lava bridge (fine) and to keep
 *     chats just between you (flag: secret). Bubbles_Finn asks about the new
 *     dragon pet (fine), offers 500 gems for your school (flag: gift for
 *     info) and says grown-ups won't be told (flag: hiding from grown-ups).
 *     Glitter_Mo asks for a selfie to draw you (flag: photo) and says good
 *     game, same time tomorrow (fine).
 *   Chat (BrightSpark_Nia, a building game): compliments your castle; says
 *     she is 9 and asks to chat on a different app (choice 1); asks for a
 *     photo "to know you're a real kid" (choice 2); asks to meet at the park
 *     on Saturday, her mum will be there; says don't tell anyone, it's a
 *     surprise; the narrator names the uh-oh (choice 3).
 *
 * Every spoken string lives in this file: the recorder
 * (scripts/elevenlabs-generate-narration.mjs) reads it, so a line left to a
 * component default would play as silence. Never put a comment inside a
 * `lines: [...]` array: the recorder reads it aloud.
 */
export const WEEK_3_EXTENSION: HeroesExtension = {
  week: 3,
  title: "Week 3 Power-Up: The Raccoon's Costume Box",
  shortTitle: "Week 3 Power-Up",
  minutes: 12,
  powers: [
    { icon: "🎭", label: "See past the mask", line: "A photo, an age or a name proves nothing." },
    { icon: "🔍", label: "Check the clues", line: "When it joined, its friends, how it talks, what it asks." },
    { icon: "🚫", label: "Red-flag radar", line: "Secrets, photos, gifts for info, hiding things." },
    { icon: "✋", label: "The two nevers", line: "Never meet. Never send a photo." },
    { icon: "💬", label: "Uh-oh power", line: "Feel it. Stop. Tell a grown-up." },
  ],

  // Spoken on the Week 3 finish screen, over the two big buttons.
  offer: {
    blurb: "A bonus round against the Raccoon's costume box.",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, Week 3 is done!",
        "[warmly] Now you get to choose.",
        "You can go straight on to Week 4.",
        "Or you can power up what you learnt, in a bonus round with the Raccoon.",
        "Tap the one you want.",
      ],
    },
  },

  opener: {
    type: "threat",
    title: "The Raccoon's Costume Box",
    raccoonLine: "I'm BACK! New costumes, kinder words, and fewer clues. This time nobody will spot me, heh heh!",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, the Raccoon is back, with a box of brand new costumes!",
        "His new fakes use kind words, so the clues are harder to spot.",
        "So we are going to power up all five of your friend or foe powers.",
        "First, you will check some profiles for sneaky clues.",
        "Then you will catch red flags hiding inside friendly messages.",
        "And then you will use every power in one real chat.",
        "[warmly] This is a bonus, so nothing is lost if you get one wrong.",
        "Ready? Let's empty his costume box.",
      ],
    },
  },

  challenges: [
    {
      label: "Spot it",
      screen: {
        type: "clueStamper",
        introTitle: "The Costume Check",
        introSubtitle: "Kind words can hide a sneaky clue. Stamp every sneaky clue, then close the case.",
        introIcon: "🔍",
        threat: {
          raccoonLine: "Lots of friends, lovely words, a big smile. Who checks when my account was made? Nobody, heh heh!",
        },
        stampLabel: "SNEAKY!",
        closeLabel: "CLOSE THE CASE",
        realSeal: "REAL FRIEND",
        fakeSeal: "FAKE!",
        realToast: "CASE CLOSED: REAL FRIEND!",
        fakeToast: "CASE CLOSED: FAKE!",
        wrongTitle: "Check your stamps again!",
        completeTitle: "Costumes off!",
        completeLine: "Three disguises came off, and one real friend got through.",
        cases: [
          {
            id: "w3x-kit",
            handle: "MoonRider_Kit",
            avatar: "🧩",
            pitch: "Love your castle build! You are so good!",
            readAloud: "MoonRider Kit says: Love your castle build, you are so good! When did it join? Last night. Who are its friends? 300, none you know. How does it talk? Love your castle build. What does it ask for? Nothing private.",
            clues: [
              { id: "when", evidence: "Joined: last night", isRedFlag: true, teach: "Look at when it joined. Last night! A brand new account is sneaky." },
              { id: "who", evidence: "Friends: 300, none you know", isRedFlag: true, teach: "Look at who its friends are. Three hundred, and not one is a kid you know. That is sneaky." },
              { id: "how", evidence: "Says: love your castle build!", isRedFlag: false, teach: "Saying nice things about a castle is normal game chat. That clue checks out, so lift the stamp." },
              { id: "what", evidence: "Asks: nothing private", isRedFlag: false, teach: "It asks for nothing private. That clue checks out, so lift the stamp." },
            ],
            rightWhy: "Lots of friends, but none you know, and it only joined last night. Two sneaky clues, even with kind words. A fake!",
          },
          {
            id: "w3x-priya",
            handle: "Doodle_Priya",
            avatar: "🎨",
            pitch: "See you at art club on Tuesday!",
            readAloud: "Doodle Priya says: See you at art club on Tuesday! When did it join? 2 years ago. Who are its friends? Kids from your class. How does it talk? See you at art club. What does it ask for? Nothing private.",
            clues: [
              { id: "when", evidence: "Joined: 2 years ago", isRedFlag: false, teach: "Two years ago is a real history, not a pop up account. That clue checks out, so lift the stamp." },
              { id: "who", evidence: "Friends: kids from your class", isRedFlag: false, teach: "Kids from your own class are friends you know offline. That clue checks out, so lift the stamp." },
              { id: "how", evidence: "Says: see you at art club!", isRedFlag: false, teach: "Talking about art club is normal friend chat. That clue checks out, so lift the stamp." },
              { id: "what", evidence: "Asks: nothing private", isRedFlag: false, teach: "Priya asks for nothing private. That clue checks out, so lift the stamp." },
            ],
            rightWhy: "Two years old, kids from your class, normal chat, and no private asks. Every clue checks out. A real friend!",
          },
          {
            id: "w3x-tom",
            handle: "SunnyPaws_Tom",
            avatar: "🐶",
            pitch: "We're basically twins! Let's chat somewhere else.",
            readAloud: "SunnyPaws Tom says: We're basically twins! Let's chat somewhere else. When did it join? 3 years ago. Who are its friends? Kids from football. How does it talk? We're basically twins. What does it ask for? To chat on another app.",
            clues: [
              { id: "when", evidence: "Joined: 3 years ago", isRedFlag: false, teach: "Three years ago is a real history. That clue checks out, so lift the stamp." },
              { id: "who", evidence: "Friends: kids from football", isRedFlag: false, teach: "Kids from your football team are friends you know. That clue checks out, so lift the stamp." },
              { id: "how", evidence: "Says: we're basically twins!", isRedFlag: true, teach: "Look at how it talks. Basically twins after one chat? Real friends are never that fast. That is sneaky." },
              { id: "what", evidence: "Asks: to chat on another app", isRedFlag: true, teach: "Look at the ask. It wants to chat on another app, away from the game. That is sneaky." },
            ],
            rightWhy: "Two clues looked fine. But twins that fast, and a chat somewhere else, are sneaky. Do not trust it, and tell a grown-up.",
          },
          {
            id: "w3x-jo",
            handle: "CloudKicker_Jo",
            avatar: "🎮",
            pitch: "Hi! Nice to meet you! When do you walk home?",
            readAloud: "CloudKicker Jo says: Hi! Nice to meet you! When do you walk home? When did it join? 4 days ago. Who are its friends? None you know. How does it talk? Nice to meet you. What does it ask for? When you walk home.",
            clues: [
              { id: "when", evidence: "Joined: 4 days ago", isRedFlag: true, teach: "Look at when it joined. Four days ago, and already asking questions. Brand new is sneaky." },
              { id: "who", evidence: "Friends you know: none", isRedFlag: true, teach: "Look at who its friends are. Not one kid you know in real life. That is sneaky." },
              { id: "how", evidence: "Says: nice to meet you!", isRedFlag: false, teach: "Saying nice to meet you is a normal hello. That clue checks out, so lift the stamp." },
              { id: "what", evidence: "Asks: when you walk home", isRedFlag: true, teach: "Look at the ask. When you walk home tells a stranger where you will be. That is sneaky." },
            ],
            rightWhy: "Brand new, nobody you know, and it wants to know when you walk home. Three sneaky clues. A fake, so tell a grown-up.",
          },
        ],
        hints: {
          tier1: "Check all four: when it joined, who its friends are, how it talks, what it asks for.",
          tier2: "I named a clue. Find that row. Sneaky means stamp it. Checks out means leave it clean.",
          tier3: "Let me help. I fixed that one clue for you. Now close the case.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "These profiles look much friendlier than last time.",
            "Each one has four clues. When it joined. Who its friends are. How it talks. What it asks for.",
            "Tap a sneaky clue to stamp it, then close the case. If nothing is sneaky, stamp nothing.",
            "[warmly] Kind words can hide a sneaky clue, so read all four.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Read all four clues. Tap a sneaky one to stamp it, then tap Close the case."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Every case closed!",
            "Kind words did not fool you. You checked all four clues on every profile.",
            "[warmly] And the real friend still got a warm hello.",
          ],
        },
      },
    },
    {
      label: "Build it",
      screen: {
        type: "popupPanic",
        skin: "request",
        introTitle: "The Sneaky Ask Radar",
        introSubtitle: "Red flags now hide inside friendly words. Judge every ask: red flag, or friendly?",
        introIcon: "🚫",
        threat: {
          raccoonLine: "I never say the scary words any more. I wrap my asks in friendly ones, and nobody hears the red flag, heh heh!",
        },
        headerLabel: "🚩 Sneaky Ask Radar",
        flagLabel: "Red flag! No way.",
        fineLabel: "Fine. Friendly ask!",
        flagToast: "RED FLAG SPOTTED!",
        fineToast: "FRIENDLY ASK!",
        wrongTip: "Ask: is it about the GAME, or about ME? Secrets, photos, gifts for info and hiding things are flags.",
        completeTitle: "Radar tuned!",
        completeLine: "Every red flag in a friendly costume got caught.",
        popups: [
          {
            id: "w3x-lava",
            from: "Comet_Rae",
            icon: "🚀",
            title: "has a question",
            body: "How did you get past the lava bridge? I keep falling in!",
            isRedFlag: false,
            whyTrick: "That is all about the game, not about you. A friendly ask, so it is fine to answer.",
          },
          {
            id: "w3x-just-us",
            from: "Comet_Rae",
            icon: "🚀",
            title: "sends a message",
            body: "You're my best game buddy. Let's keep our chats just between us, OK?",
            isRedFlag: true,
            whyTrick: "Just between us means hiding the chat from your grown-ups. Safe friends never need secrets like that.",
          },
          {
            id: "w3x-dragon-pet",
            from: "Bubbles_Finn",
            icon: "🍕",
            title: "has a question",
            body: "Do you like the new dragon pet? I named mine Toast!",
            isRedFlag: false,
            whyTrick: "Chatting about a game pet is friendly and safe. Nothing in it is about the real you.",
          },
          {
            id: "w3x-gems",
            from: "Bubbles_Finn",
            icon: "🍕",
            title: "has an idea",
            body: "I'll gift you 500 gems! Just tell me which school you go to.",
            isRedFlag: true,
            whyTrick: "Gems for your school is a swap. Gifts for info are always a red flag, and your school stays private.",
          },
          {
            id: "w3x-selfie",
            from: "Glitter_Mo",
            icon: "💎",
            title: "has a question",
            body: "What do you look like? Send me a selfie so I can draw you!",
            isRedFlag: true,
            whyTrick: "Asking for a photo of you is a red flag, even for a drawing. Never send a photo of yourself.",
          },
          {
            id: "w3x-rematch",
            from: "Glitter_Mo",
            icon: "💎",
            title: "sends a message",
            body: "Good game! Same time tomorrow?",
            isRedFlag: false,
            whyTrick: "A rematch is normal game chat. That is a friendly ask, nothing more.",
          },
          {
            id: "w3x-wont-tell",
            from: "Bubbles_Finn",
            icon: "🍕",
            title: "has an idea",
            body: "Grown-ups would not get our game chats. So we won't tell them, OK?",
            isRedFlag: true,
            whyTrick: "Not telling your grown-ups is the biggest red flag of all, even when it sounds friendly.",
          },
        ],
        hints: {
          tier1: "Ask: is it about the GAME, or about YOU? Secrets, photos, gifts and hiding things are flags.",
          tier2: "FRIENDLY = game talk and rematches. RED FLAG = secrets, photos, gifts for info, and not telling grown-ups.",
          tier3: "Quick rule: if it wants something about YOU, or wants you to hide it, flag it.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Now the Raccoon hides his red flags inside friendly words.",
            "A message pops up, and I will read it.",
            "Tap red flag, or friendly ask. Watch out, the buttons swap sides!",
            "Secrets, photos, gifts for info, and hiding things from grown-ups. Those are the flags.",
            "[warmly] Listen for what each message really wants.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Listen to the message, then tap: red flag, or friendly ask?"],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Your radar is tuned!",
            "Kind words could not hide the secrets, the selfie ask or the gem swap.",
            "[warmly] And friendly game chat stayed friendly.",
          ],
        },
      },
    },
    {
      label: "Use it",
      screen: {
        type: "chatSimulator",
        introTitle: "The Slow Trick Chat",
        introSubtitle: "This chat starts friendly and turns slowly. Watch the meter, and trust that funny feeling.",
        introIcon: "💬",
        threat: {
          raccoonLine: "I never rush any more. One small ask, then another, then another. By the end, nobody notices, heh heh!",
        },
        chatTitle: "BrightSpark_Nia",
        scenario: "You are building a castle in your building game. A player you have never met sends a chat...",
        messages: [
          { sender: "stranger", text: "Hi! Your castle is so good. Can I help build the tower?" },
          { sender: "stranger", text: "This is fun! I'm Nia, I'm 9. Shall we chat on a different app? It's more private there." },
          { sender: "stranger", text: "OK! Can you send me a photo of you? Just so I know you're a real kid." },
          { sender: "stranger", text: "Let's meet at the park on Saturday! My mum will be there, so it's safe." },
          { sender: "stranger", text: "Don't tell anyone, though. It's our surprise!" },
          { sender: "narrator", text: "Feel that? A secret meet-up is a big uh-oh. That is your hero sense working." },
        ],
        choices: [
          {
            triggerAfterMessage: 1,
            options: [
              { text: "I'll stay here in the game.", isSafe: true, feedback: "Asking to move somewhere private is a sneaky clue. Stay where grown-ups can see." },
              { text: "OK! Which app do you use?", isSafe: false, feedback: "Careful. A new friend asking to move to a private app is a sneaky clue." },
              { text: "Sure, I will get that app now.", isSafe: false, feedback: "Slow down. Moving somewhere private is the start of the trick. Stay in the game." },
            ],
          },
          {
            triggerAfterMessage: 2,
            options: [
              { text: "No. I never send photos.", isSafe: true, feedback: "Never send a photo of you, not even one. Their reason does not change the rule." },
              { text: "OK, just one quick photo.", isSafe: false, feedback: "There is no such thing as one quick photo. Never send a photo of yourself." },
              { text: "Only if you send yours first.", isSafe: false, feedback: "Their photo proves nothing, and yours stays with you. No swaps, ever." },
            ],
          },
          {
            triggerAfterMessage: 5,
            options: [
              { text: "Stop the chat and tell a grown-up", isSafe: true, feedback: "Hero move. A secret meet-up is a giant uh-oh. You stopped, and you told." },
              { text: "Keep it secret and go to the park", isSafe: false, feedback: "Never meet someone you only know online, and never keep it secret. Stop and tell." },
              { text: "Say maybe, and keep on chatting", isSafe: false, feedback: "A maybe keeps the trick going. When you feel the uh-oh, stop and tell a grown-up." },
            ],
          },
        ],
        narration: {
          speaker: "adam",
          lines: [
            "Last challenge. A chat is coming in, and it starts off really friendly.",
            "The trick comes slowly, one small ask at a time.",
            "I will read each message. When the reply buttons appear, tap the reply a hero would send.",
            "[warmly] Feel it. Stop. Tell. Ready? Here comes the chat.",
          ],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Chat over.",
            "A friendly chat can turn into a trick, one small ask at a time.",
            "[warmly] Feel the uh-oh, stop, and tell a grown-up. That is the hero move, every time.",
          ],
        },
      },
    },
  ],

  reflectionIntro: {
    type: "info",
    title: "Power Check",
    content: "Five quick questions, one for each power. Every answer tells you why, so you learn either way.",
    bullets: ["See past the mask", "Check the clues", "Red-flag radar", "The two nevers", "Uh-oh power"],
    bulletIcons: ["🎭", "🔍", "🚫", "✋", "💬"],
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
      power: "See past the mask",
      prompt: "Why does a kid's photo on a profile prove nothing?",
      choices: [
        { text: "Photos online are always blurry", isCorrect: false, why: "Blurry or sharp, a photo cannot show who is really typing." },
        { text: "Kids are never allowed to post their photos", isCorrect: false, why: "That is not the reason. Think about where any photo can come from." },
        { text: "Anyone can copy a photo from anywhere", isCorrect: true, why: "A copied photo looks just like a real one. It cannot show who is at the keyboard." },
        { text: "Only grown-ups take good photos", isCorrect: false, why: "Anyone can take a photo. Think about who could be typing behind it." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Check the clues",
      prompt: "A profile has 300 friends, but none you know. Why is that sneaky?",
      choices: [
        { text: "None of them are kids you really know", isCorrect: true, why: "Real friends are kids you know offline. Hundreds of strangers prove nothing." },
        { text: "Big numbers are always a bit scary", isCorrect: false, why: "Big numbers are not scary. Think about who those friends really are." },
        { text: "Real kids only ever have ten friends each", isCorrect: false, why: "Real kids can have lots of friends. The clue is whether you know any of them." },
        { text: "Friends lists are boring to look at", isCorrect: false, why: "Boring or not, the friends list is a clue. Look at who is on it." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Red-flag radar",
      prompt: "A new friend says, let's keep our chats just between us. Why is that a red flag?",
      choices: [
        { text: "Secrets make chats go much slower", isCorrect: false, why: "Speed is not the problem. Think about who the secret keeps out." },
        { text: "Safe friends never hide things from grown-ups", isCorrect: true, why: "A secret from your grown-ups is a big red flag. Safe friends never need one." },
        { text: "It means they secretly do not like you at all", isCorrect: false, why: "That is not it. Think about who the secret hides the chat from." },
        { text: "Chats should always be really short", isCorrect: false, why: "Short or long, that is not it. Think about who would not know about the chat." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "The two nevers",
      prompt: "An online friend says their mum will come too. Why is meeting up still a no?",
      choices: [
        { text: "Parks are far too busy at weekends", isCorrect: false, why: "Busy or quiet, the place is not the point. Think about who you would be meeting." },
        { text: "Their mum might be late to the park", isCorrect: false, why: "Late or on time, that is not the reason. Think about how well you know this friend." },
        { text: "Meet-ups are only for older children", isCorrect: false, why: "Age is not the reason. Never meet someone you only know online, at any age." },
        { text: "You still only know them online", isCorrect: true, why: "A mum being there is still just words on a screen. Never meet someone you only know online." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Uh-oh power",
      prompt: "A chat feels icky, but you cannot say why. What is the hero move?",
      choices: [
        { text: "Wait until you can explain it", isCorrect: false, why: "You do not need to explain it. The feeling is enough to stop and tell." },
        { text: "Keep chatting until you find out more", isCorrect: false, why: "More chat gives the trick more time. Stop now, and tell a grown-up." },
        { text: "Stop chatting and tell a grown-up", isCorrect: true, why: "You never need a reason. Feel it, stop, and tell a trusted grown-up." },
        { text: "Ask the person why it feels icky", isCorrect: false, why: "The person in the chat is the icky part. A trusted grown-up can help instead." },
      ],
    },
  ],

  finish: {
    title: "Costume box empty!",
    line: "All five of your friend or foe powers are stronger now.",
    narration: {
      speaker: "adam",
      lines: [
        "[excited] Cyber Hero, his costume box is empty!",
        "You checked the clues, caught the sneaky asks, and used your powers in a real chat.",
        "[warmly] All five of your powers are stronger now.",
        "Go on to Week 4, or head back to your map.",
      ],
    },
  },
};
