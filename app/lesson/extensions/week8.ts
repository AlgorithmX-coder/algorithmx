import type { HeroesExtension } from "./types";

/**
 * Week 8 Power-Up: The Raccoon's Photo Wall.
 *
 * The optional extension for Week 8 (Photos & Videos: Think Before You
 * Share), about 10-15 minutes. Same darkroom world, cast and look as the
 * week; only existing art and the week's own engines; every word new. A step
 * harder than the week: a close friends story still makes copies, an unsend
 * button cannot reach a saved copy, one friend tries to answer for another,
 * and a sticky note is a secret too.
 *
 * The story: the Raccoon has pinned up a photo wall. Every copy, face and
 * clue he could grab is on it, and nobody asked a single friend.
 *
 *   Opener      the Raccoon's photo wall (threat scene)
 *   Spot it     undoTest (Week 8's Undo Test): three new shares, check every
 *               phone, tap the true card
 *   Build it    askRing (Week 8's Ask Ring): three group photos, ask every
 *               face, then POST or keep it off the internet
 *   Use it      believeOMeter, doors skin (Week 8's Door Dial): five photos,
 *               turn the needle to the door that fits
 *   Reflection  five "why" questions, one per power (QuickCheck, reason shown
 *               and spoken for every option, wrong = teach then try again)
 *   Finish      what you powered up; on to Week 9 or back to the map
 *
 * Fact table (every later line is written from this, standard rule 1):
 *   Names (easy to hear apart, none from the week): Ruby, Oscar, Priya,
 *   Finn, Lily, Hugo.
 *   Undo Test rounds:
 *     Close friends story (dance move): Ruby screen recorded it, Oscar saved
 *       it, Priya sent it to her sister. True: close friends still got
 *       copies they can keep.
 *     Unsend button: Finn saved it first, Hugo took a screenshot, Lily
 *       already sent it on. True: unsend cannot reach a saved copy.
 *     Account closed: Hugo saved it last week, Lily reposted it, Oscar has
 *       it in his downloads. True: closing your account leaves their copies.
 *   Ask Ring rounds:
 *     Picnic: Ruby yes, Oscar no (eyes shut, crop me out), Priya yes. Post.
 *     Football: Finn yes, Lily no (not anywhere, her dad says no team photos
 *       online). Keep it off the internet.
 *     School play: Hugo yes ("Priya won't mind"), Priya no (leave me out).
 *       Hugo can only answer for Hugo. Post without Priya.
 *   Door Dial photos (5): painted pebble for the online craft fair
 *     (Everyone); class in costume for the school's own app (School); silly
 *     video with Finn and Hugo, a street sign behind, both said yes to the
 *     friends' chat (Friends); a sticky note with your password on it (Just
 *     me); a snowman made of snow and buttons for the online snow contest
 *     (Everyone).
 *
 * Every spoken string lives in this file: the recorder
 * (scripts/elevenlabs-generate-narration.mjs) reads it, so a line left to a
 * component default would play as silence. Never put a comment inside a
 * `lines: [...]` array: the recorder reads it aloud.
 */
export const WEEK_8_EXTENSION: HeroesExtension = {
  week: 8,
  title: "Week 8 Power-Up: The Raccoon's Photo Wall",
  shortTitle: "Week 8 Power-Up",
  minutes: 12,
  powers: [
    { icon: "🗑️", label: "Copies stay out", line: "Delete only ever deletes your own copy." },
    { icon: "💬", label: "Their face, their call", line: "Every face in a photo gets asked first." },
    { icon: "🔍", label: "Photos talk", line: "Crests, signs and numbers can give you away." },
    { icon: "🚪", label: "The door that fits", line: "Faces and clues get the smallest door." },
    { icon: "🧠", label: "Look, think, ask", line: "Three checks before every share." },
  ],

  // Spoken on the Week 8 finish screen, over the two big buttons.
  offer: {
    blurb: "A bonus round at the Raccoon's photo wall.",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, Week 8 is done!",
        "[warmly] Now you get to choose.",
        "You can go straight on to Week 9.",
        "Or you can power up what you learnt, in a bonus round with the Raccoon.",
        "Tap the one you want.",
      ],
    },
  },

  opener: {
    type: "threat",
    title: "The Raccoon's Photo Wall",
    raccoonLine: "Welcome to my photo wall! Copies, faces and clues, all pinned up. And nobody asked a single friend, heh heh!",
    narration: {
      speaker: "adam",
      lines: [
        "Cyber Hero, the Raccoon has pinned up a photo wall!",
        "Every copy, face and clue he could grab is on it.",
        "So we are going to power up all five of your photo powers.",
        "First, you will spot where the copies go, even after delete.",
        "Then you will ask every face in three group photos.",
        "And then you will pick the right door for five photos.",
        "[warmly] This is a bonus, so nothing is lost if you get one wrong.",
        "Ready? Let's take down his photo wall.",
      ],
    },
  },

  challenges: [
    {
      label: "Spot it",
      screen: {
        type: "undoTest",
        introTitle: "The Copy Trail",
        introSubtitle: "Three new shares. Tap SHARE, then DELETE, then check every friend's phone. Then tap the card that is true.",
        introIcon: "🗑️",
        threat: {
          raccoonLine: "Close friends only? Unsend? Close your account? Ha! Every copy I grab stays on my wall.",
        },
        shareLabel: "SHARE",
        deleteLabel: "DELETE",
        goneChip: "Gone from your phone",
        theirCopyChip: "Still on their phone",
        youLabel: "You",
        trueToast: "TRUE!",
        wrongTitle: "That's the fib",
        completeTitle: "Copy trail followed!",
        completeLine: "Delete, unsend or close: their copies stay.",
        rounds: [
          {
            id: "w8x-story",
            caption: "A close friends story: your best dance move",
            photoIcon: "🤳",
            readAloud: "A story just for close friends: your best dance move. Tap SHARE. Then tap DELETE, and check every phone.",
            friends: [
              { id: "ruby", name: "Ruby", reaction: "Screen recorded it!" },
              { id: "oscar", name: "Oscar", reaction: "Saved the video!" },
              { id: "priya", name: "Priya", reaction: "Sent it to my sister!" },
            ],
            cardPrompt: "So what is true?",
            cards: [
              { text: "A close friends story can never ever be copied.", isTrue: false, whyWrong: "Look at Ruby's phone. A screen recording is a brand new copy, close friends or not." },
              { text: "Only the first friend could keep a copy.", isTrue: false, whyWrong: "Look at all three phones. Every friend who saw it could keep a copy." },
              { text: "Close friends still got copies they can keep.", isTrue: true, whyWrong: "" },
            ],
            why: "Close friends is still three phones and three copies. A small audience is good, but copies can still travel.",
          },
          {
            id: "w8x-unsend",
            caption: "A photo with an unsend button",
            photoIcon: "↩️",
            readAloud: "A photo with an unsend button. Share it, tap DELETE to unsend it, then check every friend's phone.",
            friends: [
              { id: "finn", name: "Finn", reaction: "Saved it first!" },
              { id: "hugo", name: "Hugo", reaction: "Screenshot!" },
              { id: "lily", name: "Lily", reaction: "Already sent it on!" },
            ],
            cardPrompt: "So what is true?",
            cards: [
              { text: "Unsend cannot reach a copy a friend saved.", isTrue: true, whyWrong: "" },
              { text: "Unsend wipes every copy on every phone.", isTrue: false, whyWrong: "Look at Finn's phone. Unsend cleared the chat, but his saved copy never moved." },
              { text: "If you unsend really fast, nobody ever saw it.", isTrue: false, whyWrong: "A second is plenty. Hugo took a screenshot before you even tapped unsend." },
            ],
            why: "Unsend only cleared the chat. A saved photo, a screenshot and a send-on are copies it can never reach.",
          },
          {
            id: "w8x-closed",
            caption: "Your old photo, then you close your account",
            photoIcon: "🚪",
            readAloud: "Your old photo, and now you close your whole account. Share it, delete it, and check every friend's phone.",
            friends: [
              { id: "hugo", name: "Hugo", reaction: "Saved it last week!" },
              { id: "lily", name: "Lily", reaction: "Reposted it!" },
              { id: "oscar", name: "Oscar", reaction: "It's in my downloads!" },
            ],
            cardPrompt: "So what is true?",
            cards: [
              { text: "Closing your account deletes every last copy.", isTrue: false, whyWrong: "Your account only held your copy. Hugo, Lily and Oscar keep theirs on their own phones." },
              { text: "Closing your account leaves their copies.", isTrue: true, whyWrong: "" },
              { text: "The app forgets your photos when you leave.", isTrue: false, whyWrong: "The app keeps its own copy on its own computers, and your friends keep theirs too." },
            ],
            why: "Your account closed, and three copies stayed on three phones. Once it's out, it's out, so the thinking comes first.",
          },
        ],
        hints: {
          tier1: "After you tap DELETE, look at every friend's phone. Which copies are still there?",
          tier2: "Delete, unsend and closing your account only touch YOUR copy. Saves, screenshots and send-ons stay where they landed.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Time to follow the copy trail.",
            "Each photo has a new way out: a close friends story, an unsend button, and a closed account.",
            "Tap share, then tap delete, then tap each friend's phone to check it.",
            "Then tap the card that is true. Some fibs sound very sensible.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Here is your phone, and your friends' phones all around it."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Copy trail followed!",
            "Close friends, unsend, or a closed account. None of them reached the copies on other phones.",
            "[warmly] So you do your thinking before you share.",
          ],
        },
      },
    },
    {
      label: "Build it",
      screen: {
        type: "askRing",
        introTitle: "The Group Photo",
        introSubtitle: "Three group photos. Tap each friend to ask. A yes glows. A no needs your hero move. Then POST lights up.",
        introIcon: "💬",
        threat: {
          raccoonLine: "Ask everyone? Too slow! One friend says yes for the whole group, and up it goes, heh heh!",
        },
        postLabel: "POST",
        leaveOutLabel: "Leave them out",
        dontPostLabel: "Don't post it",
        yesChip: "Yes!",
        noChip: "No thanks",
        leftOutChip: "Left out",
        postToast: "POSTED WITH A YES!",
        keptToast: "KEPT OFF THE INTERNET!",
        wrongTitle: "Listen to that no again",
        completeTitle: "Every group photo asked!",
        completeLine: "Their face, their call. Everyone answers for themselves.",
        rounds: [
          {
            id: "w8x-picnic",
            caption: "Picnic: you, Ruby, Oscar and Priya",
            photoIcon: "🧺",
            readAloud: "A picnic photo: you, Ruby, Oscar and Priya on a big blanket. Tap each friend to ask before you post.",
            friends: [
              { id: "ruby", name: "Ruby", answer: "yes", says: "Yes! I love that one.", readAloud: "Ruby says: Yes! I love that one." },
              {
                id: "oscar",
                name: "Oscar",
                answer: "no",
                says: "Not that one, my eyes are shut! Crop me out, please.",
                readAloud: "Oscar says: Not that one, my eyes are shut! Crop me out, please.",
                noMove: "leaveOut",
                why: "Oscar only wanted himself out, so crop him out. The others said yes, so the rest can be posted.",
                whyWrong: "Oscar asked to be cropped out, not for the whole photo to stay hidden. Leave him out, and the yeses still count.",
              },
              { id: "priya", name: "Priya", answer: "yes", says: "Go for it!", readAloud: "Priya says: Go for it! Post it." },
            ],
            why: "Three faces asked. Oscar left out, and two yeses posted. Everyone had a say before it went anywhere.",
          },
          {
            id: "w8x-football",
            caption: "Football: you, Finn and Lily in team shirts",
            photoIcon: "⚽",
            readAloud: "A football photo: you, Finn and Lily in your team shirts. Tap each friend to ask before you post.",
            friends: [
              { id: "finn", name: "Finn", answer: "yes", says: "Sure, post it!", readAloud: "Finn says: Sure, post it!" },
              {
                id: "lily",
                name: "Lily",
                answer: "no",
                says: "Please don't post it anywhere. My dad says no team photos online.",
                readAloud: "Lily says: Please don't post it anywhere. My dad says no team photos online.",
                noMove: "dontPost",
                why: "Her no was for the whole photo, so it stays private. One no keeps it off the internet, even with a yes beside it.",
                whyWrong: "Lily said not anywhere, so cropping her out is not enough. This one stays off the internet.",
              },
            ],
            why: "One no for the whole photo, so it stays off the internet. Finn's yes cannot outvote Lily's no.",
          },
          {
            id: "w8x-play",
            caption: "School play: you, Hugo and Priya on stage",
            photoIcon: "🎭",
            readAloud: "A school play photo: you, Hugo and Priya on stage. Tap each friend to ask before you post.",
            friends: [
              { id: "hugo", name: "Hugo", answer: "yes", says: "Yes! And Priya won't mind, just post it.", readAloud: "Hugo says: Yes! And Priya won't mind, just post it." },
              {
                id: "priya",
                name: "Priya",
                answer: "no",
                says: "I don't like my face in that one. Leave me out, please.",
                readAloud: "Priya says: I don't like my face in that one. Leave me out, please.",
                noMove: "leaveOut",
                why: "Priya answered for her own face, so out she goes. Hugo's yes only counts for Hugo.",
                whyWrong: "Priya asked to be left out, not for the whole photo to stay hidden. Leave her out, and Hugo's yes still counts.",
              },
            ],
            why: "Hugo can only answer for his own face. Priya answered for hers, and her no was the one that counted.",
          },
        ],
        hints: {
          tier1: "Tap every friend and listen to exactly what they say about their own face.",
          tier2: "Crop me out means leave them out. Not anywhere means do not post it. Nobody can say yes for someone else.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Time for some group photos.",
            "These are trickier. More faces, and one friend tries to answer for another.",
            "Tap each friend to ask, and listen to exactly what they say.",
            "A yes glows. For a no, tap the hero move. Then post, or keep it off the internet.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Tap a friend in the photo to ask them."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Every group photo asked!",
            "A crop, a whole no, and a friend who tried to answer for someone else. You listened to every face.",
            "[warmly] Everyone answers for their own face.",
          ],
        },
      },
    },
    {
      label: "Use it",
      screen: {
        type: "believeOMeter",
        skin: "doors",
        introTitle: "The Right Door",
        introSubtitle: "Five photos, four doors: Just Me, Friends, School and Everyone. Turn the needle to the door that fits, then lock it in.",
        introIcon: "🚪",
        threat: {
          raccoonLine: "Big doors, big wall! Every photo through the Everyone door gets pinned up here, heh heh!",
        },
        lockLabel: "LOCK IT IN",
        itemLabel: "Photo",
        fromLabel: "",
        doneLabel: "photos through the right door",
        dialNote: "Faces and clues: a small door. Your secrets: Just me.",
        stopLabels: {
          justMe: "Just me",
          friends: "Friends",
          school: "School",
          everyone: "Everyone",
        },
        completeTitle: "Every photo through the right door!",
        completeLine: "The smallest door that fits, every time.",
        offers: [
          {
            id: "w8x-pebble",
            text: "Painted pebble for the online craft fair",
            from: "No faces, no clues",
            readAloud: "Your painted pebble, for the online craft fair. Just a pebble on a plain cloth, with no faces and no clues.",
            answer: "everyone",
            why: "A pebble on a plain cloth, made to show off. No faces and no clues, so the Everyone door fits.",
            whyWrong: "Look for faces or clues. There are none, and the craft fair is for everyone. The biggest door is safe for this one.",
          },
          {
            id: "w8x-costume",
            text: "Your class in costume for the school play",
            from: "For the school's own app",
            readAloud: "Your class in costume for the school play. It is for the school's own app, just for school families.",
            answer: "school",
            why: "Lots of faces, and it is made for school families. The School door fits, and no stranger sees your class.",
            whyWrong: "Faces mean strangers should not see it, but the photo is for school families. The School door fits.",
          },
          {
            id: "w8x-video",
            text: "Silly video with Finn and Hugo, street sign behind",
            from: "Both said yes to the friends' chat",
            readAloud: "A silly video with Finn and Hugo, with a street sign behind you. Both said yes to the friends' chat.",
            answer: "friends",
            why: "Two yeses for friends, and a street sign that strangers should not see. The Friends door fits.",
            whyWrong: "That street sign is a clue, so Everyone is too big. And Finn and Hugo said yes to friends. The Friends door fits.",
          },
          {
            id: "w8x-note",
            text: "Sticky note with your password on it",
            from: "Stuck on your screen",
            readAloud: "A photo of the sticky note with your password on it, stuck to your screen.",
            answer: "justMe",
            why: "A password is a secret, and so is a photo of it. It is a Just Me photo, with no door at all.",
            whyWrong: "A password is a secret, even in a photo. It gets no door, not even a small one. It stays Just Me.",
          },
          {
            id: "w8x-snowman",
            text: "Snowman for the online snow contest",
            from: "Just snow and buttons",
            readAloud: "Your snowman, for the online snow contest. Just snow and buttons in a white field, with no faces and no clues.",
            answer: "everyone",
            why: "Snow, buttons and a white field. Nothing gives you away, so the Everyone door fits.",
            whyWrong: "There are no faces and no clues here, just snow. The contest is for everyone, so the biggest door is safe.",
          },
        ],
        hints: {
          tier1: "Ask: are there faces or clues? Who is the photo for?",
          tier2: "No faces, no clues, made to show off: Everyone. For school families: School. Friends who said yes: Friends. Secrets: Just Me.",
        },
        narration: {
          speaker: "adam",
          lines: [
            "Last challenge. Five photos, and four doors on one dial.",
            "I will read each photo. Then tap the arrows to move the needle to the door that fits.",
            "Then tap lock it in. Take your time, there is no clock.",
            "[warmly] Faces and clues get small doors, and secrets get none.",
          ],
        },
        coachLines: {
          speaker: "adam",
          lines: ["Listen to the photo, move the needle, then tap lock it in."],
        },
        completeNarration: {
          speaker: "adam",
          lines: [
            "[proud] Every photo through the right door!",
            "A street sign, a school app, and a sticky note. You spotted every clue and every secret.",
            "[warmly] The smallest door that fits, every time.",
          ],
        },
      },
    },
  ],

  reflectionIntro: {
    type: "info",
    title: "Power Check",
    content: "Five quick questions, one for each power. Every answer tells you why, so you learn either way.",
    bullets: ["Copies stay out", "Their face, their call", "Photos talk", "The door that fits", "Look, think, ask"],
    bulletIcons: ["🗑️", "💬", "🔍", "🚪", "🧠"],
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
      power: "Copies stay out",
      prompt: "You shared a photo, then deleted it. Why can your friends still see it?",
      choices: [
        { text: "Delete is too slow to work", isCorrect: false, why: "Delete works fast, but only on your phone. Think about their phones." },
        { text: "Their copies are on their phones", isCorrect: true, why: "Delete only clears your copy. Each friend's copy stays on their own phone." },
        { text: "The photo was much too big to delete", isCorrect: false, why: "Size changes nothing. Think about where the copies landed." },
        { text: "Friends can undo your delete", isCorrect: false, why: "Nobody undoes your delete. Their copies were made the moment you shared." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Their face, their call",
      prompt: "Ruby says yes to a group photo, but Oscar says no. Why do you listen to Oscar?",
      choices: [
        { text: "Oscar is a little older than Ruby", isCorrect: false, why: "Age has nothing to do with it. Think about whose face it is." },
        { text: "Ruby will be cross if you do not listen", isCorrect: false, why: "This is not about Ruby. Think about who owns Oscar's face." },
        { text: "A no is always louder than a yes", isCorrect: false, why: "It is not about loud. Think about whose face is in the photo." },
        { text: "It is his face, so it is his call", isCorrect: true, why: "Everyone answers for their own face. Ruby's yes cannot cover Oscar." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Photos talk",
      prompt: "Why check the background before you share a photo?",
      choices: [
        { text: "A crest or sign can show where you are", isCorrect: true, why: "Crests, signs and house numbers are clues. Strangers can use them to find you." },
        { text: "So the photo looks tidy and nice for everyone", isCorrect: false, why: "Tidy is nice, but that is not the reason. Think about what strangers could spot." },
        { text: "Busy backgrounds make photos load slowly", isCorrect: false, why: "Loading has nothing to do with it. Think about clues like crests and signs." },
        { text: "Friends do not like busy pictures", isCorrect: false, why: "Friends may not mind at all. Think about what a stranger could learn." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "The door that fits",
      prompt: "A photo shows your face and your school crest. Why not use the Everyone door?",
      choices: [
        { text: "The Everyone door is always broken", isCorrect: false, why: "The door works fine. Think about who is behind it." },
        { text: "Crests look blurry for everyone", isCorrect: false, why: "Blurry or sharp, a crest still tells. Think about who could see it." },
        { text: "Everyone means strangers, forever", isCorrect: true, why: "The Everyone door opens to the whole world. A face and a crest need a smaller door." },
        { text: "Everyone would get bored of it", isCorrect: false, why: "Bored or not, that is not it. Think about strangers seeing your face and school." },
      ],
    },
    {
      type: "quickCheck",
      mode: "recall",
      power: "Look, think, ask",
      prompt: "Why do heroes look, think and ask before every share?",
      choices: [
        { text: "Because photos fade after a week", isCorrect: false, why: "Photos do not fade. Think about copies that never go away." },
        { text: "Because a share cannot be taken back", isCorrect: true, why: "Once it's out, it's out. Three quick checks first keep you and your friends safe." },
        { text: "Because looking makes your photos much sharper", isCorrect: false, why: "Looking does not change the photo. Think about what happens after you share." },
        { text: "Because the app makes you do it", isCorrect: false, why: "The app never asks. Heroes check because a share cannot come back." },
      ],
    },
  ],

  finish: {
    title: "Photo wall cleared!",
    line: "All five of your photo powers are stronger now.",
    narration: {
      speaker: "adam",
      lines: [
        "[excited] Cyber Hero, his photo wall is cleared!",
        "You followed the copy trail, asked every face, and picked every right door.",
        "[warmly] All five of your photo powers are stronger now.",
        "Go on to Week 9, or head back to your map.",
      ],
    },
  },
};
