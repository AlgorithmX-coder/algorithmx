import type { HeroesExtension } from "./types";

/**
 * Week 19 Power-Up: The Raccoon's Quiet Tricks.
 *
 * The optional extension for Week 19 (Protecting Family: Family Firewall),
 * about 10-15 minutes. Same house, cast and look as the week; only existing
 * art and engines; every word new. A step harder than the week: a trick can
 * have no rush at all, a parcel somebody really ordered can still be a trick,
 * and every moment asks which power fits.
 *
 * The story: the Raccoon is back at the house, and his tricks have gone quiet.
 * No shouting and no rush, so the family is less likely to stop and check.
 *
 *   Opener      the Raccoon's quiet tricks (threat scene)
 *   Spot it     clueStamper, photo skin (the week's own Kitchen Table
 *               game): three phones, four rows each (who is it from, was anyone expecting
 *               it, is there a rush, what does it want). Two quiet tricks,
 *               each with ONE row that checks out, and one real message
 *   Build it    passcodeForge, stones skin: Gran asks if the prize text is
 *               real, and you build your answer, three stones (how you start,
 *               what you point at, how you end)
 *   Use it      replyCards: four moments, each its own power (short words
 *               before the thumb lands, the fix after it happened, a fair
 *               house rule, point at the tell)
 *   Reflection  five "why" questions, one per power (QuickCheck, reason shown
 *               and spoken for every option, wrong = teach then try again)
 *   Finish      what you powered up; on to Week 20 or back to the map
 *
 * Week 19 itself uses explainIt, clueStamper, hearthLoom, firewallBuilder,
 * speakUp and accountRescue. Only clueStamper and firewallBuilder are Power-Up
 * engines, and the wall shows fixed words of its own ("safe habit", "bad
 * habit") that do not fit the moves after a trick, so it was left out.
 * The stamper wears its photo skin: the profile skin prints "friend request"
 * and "wants to be your friend" on every card, which is wrong for a family
 * phone. The photo skin, the stones and the reply cards take every visible
 * word from here.
 *
 * Fact table (every later line is written from this, standard rule 1):
 *   Spot it: Gran's phone (trick): "You won the garden prize! No rush. Just
 *     send your bank card number." From a number she doesn't know; she never
 *     entered a prize; no rush (checks out); wants her bank card number.
 *     Dad's phone (trick): "Your new boots are stuck! Send your card number in
 *     the next hour." From a number he never saved; Dad did order new boots
 *     (checks out); in the next hour; wants his card number. Mum's phone
 *     (real): "Hi! Swimming moves to Thursday this week. See you there. Coach
 *     Tom" From Coach Tom, a saved contact; swimming is every week; no rush;
 *     asks for nothing, no link.
 *   Build it: Gran shows you the garden prize text and asks if it is real.
 *     Starts: Good question, Gran. Let's look. (kind); Gran, everyone knows
 *     that is fake!; It is a spoofed sender header. Points: Did you enter
 *     this prize? (kind); Just trust me, it is fake.; Tap it and see what
 *     happens. Ends: Next time, ask: did I enter? (kind); Next time, just
 *     delete them all.; You fall for these every time!
 *   Use it: your little brother says "Look! This game page wants my password
 *     for extra coins!" with his thumb already moving; Mum says "I typed my
 *     password into a fake page last night. I feel so silly."; Dad suggests
 *     "New house rule: only children have to ask before buying in a game.";
 *     Grandad says "Just tell me. Is this text fake or not?"
 *
 * Every spoken string lives in this file: the recorder
 * (scripts/elevenlabs-generate-narration.mjs) reads it, so a line left to a
 * component default would play as silence. Never put a comment inside a
 * `lines: [...]` array: the recorder reads it aloud.
 */
export const WEEK_19_EXTENSION: HeroesExtension = {
  week: 19,
  title: "Week 19 Power-Up: The Raccoon's Quiet Tricks",
  shortTitle: "Week 19 Power-Up",
  minutes: 12,
  powers: [
    { icon: "🎓", label: "The Explainer", line: "Short, kind words they can use without you." },
    { icon: "🔍", label: "Tell Spotter", line: "Point at the tells. Let them spot it." },
    { icon: "🧩", label: "Quilt Maker", line: "A fair rule covers everybody, grown-ups too." },
    { icon: "🧱", label: "Wall Builder", line: "Fast and kind. Never I told you so." },
    { icon: "✋", label: "Moment Freezer", line: "A few short words, before the thumb lands." },
  ],

  // Spoken on the Week 19 finish screen, over the two big buttons.
  offer: {
    blurb: "A bonus round against the Raccoon's quiet tricks.",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, Week 19 is done!",
        "[warmly] Now you get to choose.",
        "You can go straight on to Week 20.",
        "Or you can power up what you learnt, in a bonus round with the Raccoon.",
        "Tap the one you want.",
      ],
    },
  },

  opener: {
    type: "threat",
    title: "The Raccoon's Quiet Tricks",
    raccoonLine: "I'm BACK! No more shouting, no more rushing. My new tricks are nice and quiet. Heh heh!",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, the Raccoon is back at your house!",
        "This time his tricks are quiet. No rush, and sometimes a parcel somebody really ordered.",
        "So we are going to power up all five of your family powers.",
        "First, you will check three phones on the kitchen table, and stamp the tells.",
        "Then you will build a kind answer for Gran, one stone at a time.",
        "And then you will pick the right move for four moments in the house.",
        "[warmly] This is a bonus, so nothing is lost if you get one wrong.",
        "Ready? Let's catch his quiet tricks.",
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
          when: "Who is it from?",
          who: "Was anyone expecting it?",
          how: "Is there a rush?",
          what: "What does it want?",
        },
        boardPrompt: "Read all four · tap a tell to stamp it · tap again to lift it · then tap all stamped",
        caughtLabel: { one: "trick caught", many: "tricks caught" },
        threat: {
          raccoonLine: "No rush, no shouting, just a nice quiet message. Nobody checks a QUIET one. Heh heh!",
        },
        introTitle: "The Kitchen Table",
        introSubtitle: "Three phones, three messages. Stamp every tell, then tap all stamped.",
        introIcon: "🔍",
        stampLabel: "TELL!",
        closeLabel: "ALL STAMPED",
        realSeal: "NOTHING WRONG",
        fakeSeal: "IT'S A TRICK",
        realToast: "ALL CLEAR!",
        fakeToast: "SPOTTED!",
        wrongTitle: "Check your stamps again!",
        completeTitle: "Every phone checked!",
        completeLine: "Quiet tricks caught, the real message left alone.",
        cases: [
          {
            id: "w19x-gran",
            handle: "Gran's phone",
            avatar: "📱",
            pitch: "You won the garden prize! No rush. Just send your bank card number.",
            readAloud: "Gran's phone says: you won the garden prize! No rush. Just send your bank card number. Who is it from? A number she doesn't know. Was anyone expecting it? She never entered a prize. Is there a rush? No rush, take your time. What does it want? Her bank card number.",
            clues: [
              { id: "when", evidence: "A number she doesn't know", isRedFlag: true, teach: "Look at who it is from. A number Gran never saved is a stranger. That is a tell." },
              { id: "who", evidence: "She never entered a prize", isRedFlag: true, teach: "Ask Gran first. Did she enter a garden prize? She did not, and you cannot win one you never entered." },
              { id: "how", evidence: "No rush, take your time", isRedFlag: false, teach: "There is no rush in this one. That row checks out, so lift the stamp." },
              { id: "what", evidence: "Her bank card number", isRedFlag: true, teach: "Look at what it wants. Her bank card number, for a prize she never entered. That is a tell." },
            ],
            rightWhy: "No rush this time, and it is still a trick. A stranger, a prize she never entered, and her bank card. Three tells is plenty.",
          },
          {
            id: "w19x-dad",
            handle: "Dad's phone",
            avatar: "💬",
            pitch: "Your new boots are stuck! Send your card number in the next hour.",
            readAloud: "Dad's phone says: your new boots are stuck! Send your card number in the next hour. Who is it from? A number he never saved. Was anyone expecting it? Dad did order new boots. Is there a rush? In the next hour. What does it want? His card number.",
            clues: [
              { id: "when", evidence: "A number he never saved", isRedFlag: true, teach: "Look at who it is from. Not the shop Dad bought the boots from, just a number he never saved. That is a tell." },
              { id: "who", evidence: "Dad did order new boots", isRedFlag: false, teach: "Dad really did order new boots. That row checks out, so lift the stamp." },
              { id: "how", evidence: "In the next hour", isRedFlag: true, teach: "Look at the rush. The next hour is there to stop Dad thinking. That is a tell." },
              { id: "what", evidence: "His card number", isRedFlag: true, teach: "Look at what it wants. His card number, sent by text to a stranger. That is a tell." },
            ],
            rightWhy: "Dad really is waiting for boots, and that is why the trick works. A stranger, a rush, and his card number. Three tells.",
          },
          {
            id: "w19x-mum",
            handle: "Mum's phone",
            avatar: "✉️",
            pitch: "Hi! Swimming moves to Thursday this week. See you there. Coach Tom",
            readAloud: "Mum's phone says: hi! Swimming moves to Thursday this week. See you there, Coach Tom. Who is it from? Coach Tom, a saved contact. Was anyone expecting it? Swimming is every week. Is there a rush? No rush at all. What does it want? Nothing, no link.",
            clues: [
              { id: "when", evidence: "Coach Tom, a saved contact", isRedFlag: false, teach: "Coach Tom is saved in Mum's phone under his own name. That row checks out, so lift the stamp." },
              { id: "who", evidence: "Swimming is every week", isRedFlag: false, teach: "Swimming really is every week, so this message makes sense. That row checks out, so lift the stamp." },
              { id: "how", evidence: "No rush at all", isRedFlag: false, teach: "Nothing in this message is in a hurry. That row checks out, so lift the stamp." },
              { id: "what", evidence: "Nothing, no link", isRedFlag: false, teach: "It asks for nothing, and there is nothing to tap. That row checks out, so lift the stamp." },
            ],
            rightWhy: "A saved name, a swim that really happens, no rush and nothing asked for. Not everything is a trick, and saying so matters too.",
          },
        ],
        hints: {
          tier1: "Check all four rows. A trick does not need every tell.",
          tier2: "Look for a stranger, a rush, a prize nobody entered, or an ask for a card or password.",
          tier3: "Let me help. I fixed that one row for you. Now tap all stamped.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Three phones are on the kitchen table, and each one has a message.",
            "Each message has four rows to read. Stamp every row that is a tell.",
            "Then tap all stamped.",
            "[warmly] Careful. A quiet trick can have no rush at all.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Read all four rows, stamp the tells, then tap all stamped."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Three phones checked, and every tell stamped!",
            "You caught the quiet tricks, even with no rush and real boots on the way.",
            "[warmly] And you said Mum's message was fine. That matters just as much.",
          ],
        },
      },
    },
    {
      label: "Build it",
      screen: {
        type: "passcodeForge",
        skin: "stones",
        promptIcon: "🎓",
        builtLabel: "What you say",
        threat: {
          raccoonLine: "Use the BIG words! Or just laugh at her. Then she never asks you again. Heh heh!",
        },
        introTitle: "The Kind Answer",
        introSubtitle: "Gran asks: is this garden prize text real? Build your answer, one stone at a time.",
        introIcon: "🎓",
        meterLabel: "KIND ANSWER",
        meterCountLabel: "STONES",
        meterDoneLabel: "READY!",
        strikeToast: "KIND AND CLEAR!",
        wrongTitle: "Hmm, not that stone!",
        completeTitle: "Your answer is ready!",
        completeLine: "A kind start, the tell pointed at, and a test she can keep.",
        rounds: [
          {
            id: "w19x-start",
            prompt: "How you start",
            readAloud: "The first stone. How do you start your answer to Gran?",
            options: [
              { digits: "Good question, Gran. Let's look.", tell: "Start kindly", isStrong: true, explanation: "", why: "Kind and short, and Gran is glad she asked. She will ask you again next time." },
              { digits: "Gran, everyone knows that is fake!", tell: "Tease her", isStrong: false, explanation: "That is true, and it makes Gran feel silly. She might not ask you next time." },
              { digits: "It is a spoofed sender header.", tell: "Use big words", isStrong: false, explanation: "That is true, but Gran cannot use those words. Start with short, kind ones." },
            ],
          },
          {
            id: "w19x-point",
            prompt: "What you point at",
            readAloud: "The next stone. What do you point at, so Gran can see it?",
            options: [
              { digits: "Just trust me, it is fake.", tell: "Just say fake", isStrong: false, explanation: "Then Gran has to wait for you every time. Point at the tell so she can see it." },
              { digits: "Tap it and see what happens.", tell: "Try it out", isStrong: false, explanation: "Tapping is just what the trick wants. Point at the tell instead." },
              { digits: "Did you enter this prize?", tell: "Point at the tell", isStrong: true, explanation: "", why: "A question shows her the tell, and Gran spots it herself. You cannot win a prize you never entered." },
            ],
          },
          {
            id: "w19x-end",
            prompt: "How you end",
            readAloud: "The last stone. How do you end your answer?",
            options: [
              { digits: "You fall for these every time!", tell: "Blame her", isStrong: false, explanation: "That end is about Gran, not the text. She will stop showing you." },
              { digits: "Next time, ask: did I enter?", tell: "Leave her a test", isStrong: true, explanation: "", why: "Now Gran has a test of her own. She can check the next one, even when you are at school." },
              { digits: "Next time, just delete them all.", tell: "Delete them all", isStrong: false, explanation: "Deleting every message would lose the real ones too. Leave her a test instead." },
            ],
          },
        ],
        hints: {
          tier1: "Pick the stone that is short, kind, and helps Gran check it herself.",
          tier2: "Good question, Gran, let's look. Then, did you enter this prize? Then, next time, ask: did I enter?",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Gran shows you the garden prize text, and she asks you if it is real.",
            "Now three stones build your answer, one at a time.",
            "At each stone, read all three, then tap the kind, clear one.",
            "[warmly] A wrong stone tells you why, and you try again.",
          ],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Your answer is ready!",
            "A kind start, a question about the tell, and a test Gran can keep.",
            "[warmly] Now she can check the next one on her own.",
          ],
        },
      },
    },
    {
      label: "Use it",
      screen: {
        type: "replyCards",
        threat: {
          raccoonLine: "Four moments at once! Somebody is bound to say I told you so. Heh heh!",
        },
        introTitle: "The Right Move",
        introSubtitle: "Four moments in the house. Each one needs a different power. Tap what you would say.",
        introIcon: "🏠",
        pickLabel: "What do you say?",
        roundNoun: "Moment",
        correctToast: "RIGHT MOVE!",
        wrongTitle: "Hmm, try a different move",
        completeTitle: "Every moment covered!",
        completeLine: "Quick words, a kind fix, a fair rule, and a tell pointed at.",
        scoreNoun: "right moves",
        rounds: [
          {
            id: "w19x-now",
            from: "Your little brother",
            fromIcon: "🦸",
            message: "Look! This game page wants my password for extra coins!",
            readAloud: "Your little brother's thumb is already moving. He says: look, this game page wants my password for extra coins!",
            replies: [
              { text: "Stop! That one wants your password.", isSafe: true, why: "Short, about the thing, and in time. A few quick words beat his thumb.", explanation: "Short, about the thing, and in time. A few quick words beat his thumb." },
              { text: "Let me explain passwords to you first.", isSafe: false, explanation: "His thumb lands before you finish. In two seconds, short words work best." },
              { text: "Say nothing. He never listens.", isSafe: false, explanation: "That is what most people do, and it is not a failing. Try: stop, that one wants your password." },
            ],
          },
          {
            id: "w19x-after",
            from: "Mum",
            fromIcon: "👪",
            message: "I typed my password into a fake page last night. I feel so silly.",
            readAloud: "Mum says: I typed my password into a fake page last night, and I feel so silly.",
            replies: [
              { text: "I told you those pages look odd.", isSafe: false, explanation: "That helps nobody now, and Mum might not tell you next time. Kind and fast is the move." },
              { text: "Let's change it now, together.", isSafe: true, why: "It already happened, so move fast and kindly. The old password has to stop working.", explanation: "It already happened, so move fast and kindly. The old password has to stop working." },
              { text: "Don't worry, it will be fine.", isSafe: false, explanation: "Hoping it is fine uses up the time that matters. The old password has to stop working." },
            ],
          },
          {
            id: "w19x-rule",
            from: "Dad",
            fromIcon: "👤",
            message: "New house rule: only children have to ask before buying in a game.",
            readAloud: "Dad suggests a new house rule: only children have to ask before buying in a game.",
            replies: [
              { text: "Great, grown-ups can skip it.", isSafe: false, explanation: "That rule leaves the grown-ups out, so it splits the house. A fair rule covers everybody." },
              { text: "Let's have no rules at all.", isSafe: false, explanation: "A house still needs its rules. Make this one fair, so it covers everybody." },
              { text: "What if everyone asks first?", isSafe: true, why: "Everyone means Dad too. A rule the whole house lives under is one that lasts.", explanation: "Everyone means Dad too. A rule the whole house lives under is one that lasts." },
            ],
          },
          {
            id: "w19x-tell",
            from: "Grandad",
            fromIcon: "👤",
            message: "Just tell me. Is this text fake or not?",
            readAloud: "Grandad holds up his phone and says: just tell me, is this text fake or not?",
            replies: [
              { text: "Yes, it is fake. Delete it.", isSafe: false, explanation: "That fixes one text, and he still needs you for the next. Point at a tell instead." },
              { text: "Let's look at who sent it.", isSafe: true, why: "You point at the first tell, and he spots it himself. Then he can check the next one alone.", explanation: "You point at the first tell, and he spots it himself. Then he can check the next one alone." },
              { text: "I can't say, you wouldn't get it.", isSafe: false, explanation: "That makes Grandad feel small, and he will stop asking. Point at a tell he can see." },
            ],
          },
        ],
        hints: {
          tier1: "Ask: is it happening now, already done, a house rule, or a question?",
          tier2: "Now means short words. Done means fix it kindly. A rule covers everybody. A question means point at a tell.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Now four moments happen in the house, one at a time.",
            "Each one needs a different power from this week.",
            "Listen to the moment, then tap what you would say.",
            "[warmly] Think about which power fits each one.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Read the moment, then tap what you would say."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Every moment got the right move!",
            "Quick words for your brother, and a kind fix with Mum.",
            "[warmly] A fair rule for Dad, and a tell pointed out for Grandad.",
          ],
        },
      },
    },
  ],

  reflectionIntro: {
    type: "info",
    title: "Power Check",
    content: "Five quick questions, one for each power. Every answer tells you why, so you learn either way.",
    bullets: ["The Explainer", "Tell Spotter", "Quilt Maker", "Wall Builder", "Moment Freezer"],
    bulletIcons: ["🎓", "🔍", "🧩", "🧱", "✋"],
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
      power: "The Explainer",
      prompt: "Why do short, kind words help Gran the most?",
      choices: [
        { text: "Short words are always true", isCorrect: false, why: "Big words can be true as well. Think about what Gran can do tomorrow, on her own." },
        { text: "She can use them without you", isCorrect: true, why: "Gran can check the next text on her own, even when you are at school." },
        { text: "Kind words finish quicker", isCorrect: false, why: "Speed is not the point. Think about what Gran can do tomorrow, on her own." },
        { text: "Grown-ups like short words best", isCorrect: false, why: "It is not about liking. Think about what Gran can do tomorrow, on her own." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Tell Spotter",
      prompt: "Why point at the tells, and not just say it is fake?",
      choices: [
        { text: "Pointing takes much longer", isCorrect: false, why: "Time is not the reason. Think about the next text, when you are not there." },
        { text: "Saying fake is always wrong", isCorrect: false, why: "Fake might be right. Think about the next text, when you are not there." },
        { text: "It sounds more like a teacher", isCorrect: false, why: "Nobody wants a teacher. Think about the next text, when you are not there." },
        { text: "They can spot the next one", isCorrect: true, why: "Shown the tells, they can find them alone. Told it is fake, they can only wait for you." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Quilt Maker",
      prompt: "Why must a house rule cover the grown-ups too?",
      choices: [
        { text: "Then everybody will keep it", isCorrect: true, why: "A rule that leaves people out splits the house. A rule for everybody is one that lasts." },
        { text: "Grown-ups make more mistakes", isCorrect: false, why: "Everybody makes mistakes. Think about which rules a house actually keeps." },
        { text: "Then it is a safer rule", isCorrect: false, why: "Every rule on the quilt was safe already. Think about which rules a house keeps." },
        { text: "Grown-ups like rules the most", isCorrect: false, why: "Liking rules is not it. Think about which rules a house actually keeps." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Wall Builder",
      prompt: "Why should you never say I told you so, even when it is true?",
      choices: [
        { text: "It is far too long to say", isCorrect: false, why: "Short or long, think about what happens the next time something goes wrong." },
        { text: "It makes them feel better", isCorrect: false, why: "It does the opposite. Think about what happens the next time something goes wrong." },
        { text: "Next time, they keep it secret", isCorrect: true, why: "Embarrassed people stop telling. The wall only works if people tell you when it goes wrong." },
        { text: "Grown-ups never get tricked at all", isCorrect: false, why: "Anybody can get tricked. Think about what happens the next time something goes wrong." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Moment Freezer",
      prompt: "Why does the sentence that stops a thumb have to be short?",
      choices: [
        { text: "Long words sound too bossy", isCorrect: false, why: "Bossy is about how it sounds. Think about how long a thumb takes to tap." },
        { text: "You only get two seconds", isCorrect: true, why: "The thumb is already moving. A few short words land in time, and a long speech does not." },
        { text: "Grown-ups hate long sentences", isCorrect: false, why: "Nobody minds long words over dinner. Think about how long a thumb takes to tap." },
        { text: "Short words are easier to spell", isCorrect: false, why: "You say it out loud, so spelling does not matter. Think about how long a thumb takes." },
      ],
    },
  ],

  finish: {
    title: "Quiet tricks caught!",
    line: "Every one of your five family powers is stronger now.",
    narration: {
      speaker: "adam",
      lines: [
        "[excited] Cyber Hero, the Raccoon's quiet tricks did not work!",
        "You checked the phones, built a kind answer, and picked the right moves.",
        "[warmly] All five of your powers are stronger now.",
        "Go on to Week 20, or head back to your map.",
      ],
    },
  },
};
