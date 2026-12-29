/* Case 004 Extension: The Scrapbook (Cyber Explorers, ages 9-13).
 *
 * Optional, about 16 minutes, offered once Case 004 (The Puzzle You Posted)
 * is closed. PACKRAT has started a new scrapbook. Theo, a volunteer, asked
 * ARC to audit his posts before PACKRAT gets to them, so as in the case the
 * assembly runs as an ARC audit, with his say-so. Entirely new evidence, a
 * step harder than the case, and ONLY the case's own skills:
 *   - the assembly attack: harmless crumbs, stacked and linked, make a file;
 *   - read the photo: the background and the silent location tag;
 *   - the fun quiz trap: an opinion is fun, a real fact is a security answer,
 *     and one real fact is enough;
 *   - scrub the post: black out the where and when, keep the feeling;
 *   - scrub by priority: the where and when comes down first, panic is not a plan;
 *   - PACKRAT's play: collect, link by one handle, assemble, sell;
 *   - lock down the trail: audit, location tags off, private, a different handle.
 * Everything is pretend. Kestrel Vale Academy, the Vale Otters, Elder Row and
 * Port Merrow are made up. Nobody is asked for real details.
 *
 * FACT TABLE (every stage, hint and debrief line is written from this):
 *   Theo, Year 8, handle @theo_swims on his photo app, his game and the swim
 *   forum. School: Kestrel Vale Academy. Street: Elder Row, house 23. Dog:
 *   Biscuit (his first pet). Born in March, in Port Merrow. First school:
 *   Hillside. Mum's maiden name: Marlow. Swims for the Vale Otters, training
 *   every Thursday at half five at Kestrel Vale pool; first gala this
 *   Saturday from 10 till 12.
 *   Stage 1, his new-bike photo: 4 leaks (door with 23, parcel label reading
 *   Elder Row, blazer with the school crest, the phone's location tag), 3
 *   harmless (his grin and bike, the sky, the caption). His gala post: 3 to
 *   black out (the pool, Saturday 10 till 12, find me by the lockers after),
 *   3 to keep.
 *   Stage 2, nine crumbs: harmless 3 (pizza, dogs or cats, rate the update);
 *   security answer 3 (elf name: pet + birth month; spy code: birth town +
 *   first school; wizard name: colour + mum's maiden name); where and when 3
 *   (training comment, skate park story, out of the school gates at twenty
 *   past three).
 *   Stage 3, ARC's audit file: built in one evening from public posts, with
 *   his school, street, pool, training day and time, and security answers
 *   from quizzes, all linked by one handle. Five minutes before training:
 *   the training comment first; then audit every post; location tags off;
 *   photo app private, people he knows; a different handle on each app.
 *
 * WREN says the briefing, each stage's instruction and the closing line,
 * word for word as written here (scripts/wren-voice-scripts/mission04ext.mjs),
 * and every piece of answer feedback and each debrief question (voice.ts
 * builds those lines from this file; content.test.ts checks them against the
 * script). Spoken text follows scripts/lint-wren-voice-scripts.mjs: no quote
 * marks, no handles or symbols, no capitals for stress, short sentences. */

import type { ExplorersExtension } from "./types";

export const CASE04_EXTENSION: ExplorersExtension = {
  caseNo: 4,
  caseId: "explorers-m04",
  title: "The Scrapbook",
  minutes: 16,
  solidify: "A photo full of leaks, nine crumbs to sort and a nest to starve. The same skills as the case, a step harder.",
  skills: [
    "The assembly attack, and what a photo gives away",
    "The fun quiz trap, and the where and when",
    "Scrub by priority, and starve the nest",
  ],

  briefing: {
    text: "Welcome back, Agent. You closed The Puzzle You Posted, but PACKRAT has started a new scrapbook. Theo, a volunteer, asked ARC to audit his posts before PACKRAT gets to them. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",
    voice: "/audio/wren/m04-ext-briefing.mp3",
    plan: [
      "Read the photo, then scrub the post: tap every leak in Theo's photo, then in his next post.",
      "Sort the crumbs: harmless, a security answer, or a where and when.",
      "Starve the nest: help Theo clean up his trail, one step at a time.",
    ],
  },

  stages: [
    /* --------------------------------------------- stage 1: read the photo, scrub the post */
    {
      kind: "spot",
      id: "photo",
      title: "Read the photo, scrub the post",
      minutes: 5,
      instruction:
        "Theo said yes to an ARC audit, so we can read his posts the way PACKRAT does. First, tap every leak hiding in his new photo. Then scrub the post he's about to put up. Leave the harmless bits alone.",
      voice: "/audio/wren/m04-ext-s1.mp3",
      docs: [
        {
          id: "bike",
          app: "PHOTOS · ARC AUDIT",
          from: "Theo's new-bike photo",
          ask: "Tap every leak hiding in this photo.",
          tellLabel: "Leak",
          fineLabel: "Harmless",
          lines: [
            { id: "grin", text: "In frame: Theo grinning beside his new bike", why: "That's what he pointed the camera at. A smile and a bike don't tell a stranger where to find him." },
            { id: "door", text: "In frame: his front door behind him, with the number 23 on it", tell: true, why: "A house number, right behind him. Add the street, and it's his front door on a map." },
            { id: "parcel", text: "In frame: a parcel on the step, its label reading Elder Row", tell: true, why: "The label names his street. Nobody typed it, but it's in the photo for anyone to read." },
            { id: "crest", text: "In frame: his blazer over the handlebars, with the Kestrel Vale Academy crest", tell: true, why: "The crest names his school, with no caption needed." },
            { id: "sky", text: "In frame: blue sky and the top of a tree", why: "Just a nice sky. There's nothing in it a stranger can use." },
            { id: "tag", text: "Under the photo: a location tag, added by the phone", tell: true, why: "His phone tagged the exact spot by itself. That spot is his home." },
            { id: "caption", text: "Caption: new wheels!! so happy", why: "The only words he wrote, and they're just a feeling. Feelings give a stranger nothing." },
          ],
          done: "Four leaks, and none of them in the caption he wrote. The door number, the parcel label, the crest and the silent tag. Now for the post he's about to put up.",
        },
        {
          id: "gala",
          app: "NEW POST · NOT POSTED YET",
          from: "@theo_swims",
          ask: "Tap every bit a stranger could use to find Theo in person.",
          tellLabel: "Black it out",
          fineLabel: "Keep it",
          lines: [
            { id: "nervous", text: "So nervous, but so excited!", why: "A feeling. Nerves and excitement give a stranger nothing. Keep it." },
            { id: "first", text: "My first ever swimming gala", why: "Proud news, with no place and no time. On its own, it's safe to keep." },
            { id: "pool", text: "at Kestrel Vale pool", tell: true, why: "That's a where. It names the exact building he'll be in. Black it out." },
            { id: "time", text: "this Saturday, from 10 till 12", tell: true, why: "That's a when, down to the hour. With the pool, it puts a stranger in the stands." },
            { id: "luck", text: "Wish me luck, everyone!", why: "Friendly and harmless. Nobody can find him with that." },
            { id: "lockers", text: "Come and find me by the lockers after", tell: true, why: "An open invite to meet him in person, at a set place and time. Black it out." },
          ],
        },
      ],
      solved:
        "Photo read and post scrubbed. Four leaks hid in the photo's background and tag, and three in the post. The feeling stays, and the map is gone.",
    },

    /* --------------------------------------------- stage 2: sort the crumbs */
    {
      kind: "sort",
      id: "crumbs",
      title: "Sort the crumbs",
      minutes: 5,
      instruction:
        "Now for the rest of Theo's crumbs, from his posts and the fun quizzes he joined in. Sort each one. Is it harmless, a security answer, or a where and when?",
      voice: "/audio/wren/m04-ext-s2.mp3",
      noun: "crumbs",
      bins: [
        { id: "harmless", label: "Harmless", hint: "an opinion or a feeling" },
        { id: "secret", label: "A security answer", hint: "a real fact that unlocks accounts" },
        { id: "map", label: "A where and when", hint: "could put a stranger in front of him" },
      ],
      items: [
        {
          id: "elf",
          meta: "QUIZ · Theo's reply",
          text: "Elf name = your first pet + your birth month. Mine's Biscuit March!",
          bin: "secret",
          why: "His first pet and his birth month are classic security answers. A silly name doesn't hide them.",
          hint: "Look again. What real facts did the quiz ask him to add together?",
        },
        {
          id: "training",
          meta: "COMMENT · on the swim club's page",
          text: "Training every Thursday at half five, Kestrel Vale pool. Come and watch!",
          bin: "map",
          why: "A place, a day and a time, in public. That's the crumb that could put a stranger at the poolside.",
          hint: "Look again. Does it tell anyone where he'll be, and when?",
        },
        {
          id: "pizza",
          meta: "QUIZ · Theo's reply",
          text: "Which pizza topping are you? I got pineapple!",
          bin: "harmless",
          why: "An opinion about pizza. It unlocks nothing, and it finds nobody.",
          hint: "Look again. Is this a real fact about his life, or just a bit of fun?",
        },
        {
          id: "spy",
          meta: "QUIZ · Theo's reply",
          text: "Spy code = the town you were born in + your first school. Mine's Port Merrow Hillside!",
          bin: "secret",
          why: "A birth town and a first school are past facts, not where he is now. They're exactly what an app asks to reset an account.",
          hint: "Look again. Would this find him today, or unlock his accounts?",
        },
        {
          id: "dogs",
          meta: "POLL · Theo's vote",
          text: "Dogs or cats? Dogs, obviously.",
          bin: "harmless",
          why: "An opinion about animals, not his pet's name. Opinions unlock nothing.",
          hint: "Look again. Does it give away a real name, place or date?",
        },
        {
          id: "skate",
          meta: "STORY · posted 10 minutes ago",
          text: "At the skate park on Elder Row till 4, come say hi",
          bin: "map",
          why: "A live where and when. Anyone reading it knows where he is right now, and for how long.",
          hint: "Look again. Where is he, and until when?",
        },
        {
          id: "wizard",
          meta: "QUIZ · Theo's reply",
          text: "Wizard name = your favourite colour + your mum's maiden name. Mine's Green Marlow!",
          bin: "secret",
          why: "The colour is harmless, but a mum's maiden name is a classic security answer. One real fact is enough.",
          hint: "Look again. Check each half of the quiz. Is either half a real fact?",
        },
        {
          id: "update",
          meta: "COMMENT · on a game forum",
          text: "Rate the new update out of ten? I'd give it a seven.",
          bin: "harmless",
          why: "An opinion about a game update. There's nothing in it a stranger can use.",
          hint: "Look again. Is there a real fact about Theo in it at all?",
        },
        {
          id: "gates",
          meta: "GAME CHAT · @theo_swims",
          text: "Year 8 at Kestrel Vale Academy, out the gates at twenty past three lol",
          bin: "map",
          why: "His school, and the time he walks out of its gates. That's a where and when, every school day.",
          hint: "Look again. Does it say where he'll be on a school day, and at what time?",
        },
      ],
      solved:
        "Nine crumbs, three piles. Three harmless opinions, three security answers dressed up as fun, and three that say where and when. That's the trail PACKRAT would stack into a file.",
    },

    /* --------------------------------------------- stage 3: starve the nest */
    {
      kind: "response",
      id: "nest",
      title: "Starve the nest",
      minutes: 5,
      instruction:
        "Last stage, Agent. ARC's audit file on Theo is back, and he's shocked by what's in it. Help him starve the nest, one step at a time.",
      voice: "/audio/wren/m04-ext-s3.mp3",
      friend: "Theo",
      forwarded: {
        fromName: "ARC audit file",
        address: "@theo_swims",
        body: "Built in one evening, from public posts only: his school, his street, his pool, his training day and time, and the answers to his security questions, from fun quizzes. One handle linked every crumb.",
      },
      friendSays: "I use @theo_swims on my photos, my game and the swim forum. I've got five minutes before training. Where do I even start?",
      steps: [
        {
          id: "first",
          prompt: "Theo can take down one crumb before training. Which one first?",
          options: [
            {
              text: "The comment with his training day, time and pool",
              correct: true,
              outcome: "Theo deletes it. Nobody new can read where he'll be on Thursday, or when.",
              why: "Right. A where and when could put a stranger in front of him. That always comes down first.",
            },
            {
              text: "The elf name quiz with his first pet and birth month",
              outcome: "The quiz answer goes, but the training comment stays up, still telling anyone where he'll be on Thursday.",
              why: "Security answers matter, and they come down next. A where and when comes first.",
            },
            {
              text: "An old photo where he's pulling a silly face",
              outcome: "The silly photo goes, and the training comment stays up for anyone to read.",
              why: "Embarrassing isn't the same as dangerous. Start with the crumb that could put a stranger in front of him.",
            },
            {
              text: "His whole account, all at once, to be safe",
              outcome: "Theo loses every photo and every friend, and anything already copied from his posts stays copied.",
              why: "Panic isn't a plan. Deleting everything can't unbuild a file. Scrub by priority instead.",
            },
          ],
          log: "The training comment came down first.",
        },
        {
          id: "audit",
          prompt: "The training comment is gone. How does he find the rest of his leaks?",
          options: [
            {
              text: "Delete whatever he's most embarrassed about",
              outcome: "The embarrassing posts go, but the ones with his street and his school stay up.",
              why: "Embarrassing isn't the same as dangerous. Look at each post the way PACKRAT would.",
            },
            {
              text: "Post lots of new things to bury the old ones",
              outcome: "The old posts are still there, one scroll down, and the new ones add fresh crumbs.",
              why: "Burying doesn't delete anything. It just adds more crumbs to the pile.",
            },
            {
              text: "Wait until someone tells him about a leak",
              outcome: "Nobody does. The crumbs sit in public all month.",
              why: "Nobody else checks his posts for him. He has to look himself.",
            },
            {
              text: "Go through his posts the way PACKRAT would",
              correct: true,
              outcome: "Theo checks each post's background, its tags, and any where or when. He finds the bike photo and the skate park story.",
              why: "Right. You can't scrub what you haven't spotted. Audit first, then take down what you find.",
            },
          ],
          log: "Theo checked every post the way PACKRAT would.",
        },
        {
          id: "tags",
          prompt: "His bike photo carries a location tag his phone added by itself. What stops that happening again?",
          options: [
            {
              text: "Crop the photo a little tighter",
              outcome: "The picture is smaller, and the hidden tag still pins his home.",
              why: "Cropping doesn't touch the location tag, or the door number.",
            },
            {
              text: "Add a caption saying it's an old photo",
              outcome: "The caption changes, and the tag still points at his front door.",
              why: "A caption changes nothing PACKRAT reads. The tag and the background still give the place away.",
            },
            {
              text: "Turn location tags off in his phone's settings",
              correct: true,
              outcome: "His phone stops stapling a spot onto every photo. He takes the bike photo down too, because of the door and the label.",
              why: "Right. One setting closes the silent leak. The background still needs checking before each post.",
            },
            {
              text: "Wait a day before posting each photo",
              outcome: "The photo goes up a day late, still tagged with his home.",
              why: "Waiting changes when he posts, not where the tag points. Turn location tags off.",
            },
          ],
          log: "Location tags are off on his phone.",
        },
        {
          id: "private",
          prompt: "Anyone at all can see his photo app. What next?",
          options: [
            {
              text: "Keep it public, so he gets more likes",
              outcome: "More likes, and every new crumb goes straight to anyone who's looking.",
              why: "Likes aren't worth a file. Personal accounts go private.",
            },
            {
              text: "Set it to private, and only accept people he knows",
              correct: true,
              outcome: "Now only people Theo has said yes to can see his posts.",
              why: "Right. Private works when you're picky about who gets in.",
            },
            {
              text: "Set it to private, then accept every request",
              outcome: "It says private, but a stranger's request gets accepted along with everyone else's.",
              why: "Private only works if he's picky. Accepting everyone lets anyone in, PACKRAT included.",
            },
            {
              text: "Change his profile picture to a cartoon",
              outcome: "A new picture, and every post is still open to anyone.",
              why: "A picture doesn't change who can read his posts. Going private does.",
            },
          ],
          log: "His photo app is private, for people he knows.",
        },
        {
          id: "handle",
          prompt: "He uses @theo_swims on his photos, his game and the swim forum. What cuts the thread?",
          options: [
            {
              text: "Keep the handle, and add his birth year to it",
              outcome: "Now the same thread runs through every app, with a birthday tied on.",
              why: "That's still one thread, and now it hands over a security answer too.",
            },
            {
              text: "Use the same catchy handle everywhere",
              outcome: "One search for the handle finds his photos, his game and the forum.",
              why: "That's the exact thread PACKRAT pulls. One name links every crumb.",
            },
            {
              text: "Use a different handle on each app, where he can",
              correct: true,
              outcome: "His game name no longer leads to his photos, or to the swim forum.",
              why: "Right. Different handles break the thread, so one name can't link everything.",
            },
            {
              text: "Make his handle much longer",
              outcome: "A longer handle is still one handle, on every app.",
              why: "Length doesn't matter here. Using the same name everywhere does.",
            },
          ],
          log: "Each app has its own handle now.",
        },
      ],
      solved:
        "The nest is starved. The where and when came down first, then he checked every post, turned location tags off, went private and cut the thread. PACKRAT has nothing new to stack.",
    },
  ],

  /* Shown in this order, never shuffled. The right one sits second, fourth,
   * first, third and second; content.test.ts keeps it varied. */
  reflection: [
    {
      q: "None of Theo's crumbs said much on its own. So how did ARC's audit build a whole file on him in one evening?",
      skill: "The assembly attack",
      options: [
        { text: "By guessing the password to his photo app", reason: "Nobody broke in anywhere. Every crumb in the file came from a public post." },
        { text: "By stacking his public crumbs together", correct: true, reason: "Right. Each crumb was harmless alone. Stacked, and linked by one handle, they made a file." },
        { text: "By finding the one post that told it all", reason: "No single post told the whole story. The file only appears once the crumbs are stacked." },
        { text: "By asking his friends what they knew", reason: "Nobody was asked anything. Theo's own public posts were enough." },
      ],
    },
    {
      q: "Theo's caption only said new wheels, so happy. Why did his bike photo still give so much away?",
      skill: "Read the photo",
      options: [
        { text: "The caption was too short to hide anything", reason: "A longer caption wouldn't help. The leaks were in the picture, not the words." },
        { text: "Bikes are expensive, so strangers notice them", reason: "The bike wasn't the leak. It was what sat behind it, and the tag underneath." },
        { text: "He posted it at the wrong time of day", reason: "The time didn't matter. The door, the label, the crest and the tag did." },
        { text: "The background and the tag told the story", correct: true, reason: "Right. He checked the smile. The door number, the parcel label, the crest and the silent tag gave him away." },
      ],
    },
    {
      q: "The wizard name quiz asked for a favourite colour and a mum's maiden name. Why did it still go in the security answer pile?",
      skill: "The fun quiz trap",
      options: [
        { text: "One real fact is enough to make it fishing", correct: true, reason: "Right. The colour was harmless, but a mum's maiden name is a classic security answer." },
        { text: "Any quiz that mentions your mum is unsafe", reason: "Not every quiz about family is unsafe. The trap is a real fact that unlocks accounts." },
        { text: "Colours are used as passwords by most banks", reason: "Banks don't ask for your favourite colour. The maiden name was the problem." },
        { text: "Wizard quizzes are always run by scammers", reason: "Anyone can post a quiz. What matters is the fact it asks you to hand over." },
      ],
    },
    {
      q: "Theo had five minutes before training. Why did the training comment come down before the elf name quiz?",
      skill: "Scrub by priority",
      options: [
        { text: "The quiz was older, so it mattered less", reason: "Age isn't the test. Danger is, and a where and when is the most dangerous crumb." },
        { text: "Comments are easier to delete than quizzes", reason: "Both were easy to delete. The order came from which one could hurt most." },
        { text: "It could put a stranger in front of him", correct: true, reason: "Right. A real place and time beats every other leak. The quiz answer could come down after it." },
        { text: "The quiz answer was completely harmless", reason: "It wasn't harmless. A first pet and a birth month are security answers. It just comes second." },
      ],
    },
    {
      q: "Theo used one handle on his photos, his game and the swim forum. Why did a different handle on each app help so much?",
      skill: "Know PACKRAT's play",
      options: [
        { text: "A new handle gets him more followers", reason: "Followers don't matter here. What matters is what links his accounts." },
        { text: "It cut the thread that linked his crumbs", correct: true, reason: "Right. One handle let PACKRAT pull every crumb from every app. Different handles break the link." },
        { text: "PACKRAT can't read handles with numbers in", reason: "He reads anything public. Adding numbers keeps the same thread." },
        { text: "It hides his posts from his own friends", reason: "His friends can still find him. It only stops one name linking everything." },
      ],
    },
  ],

  debrief: {
    proved: [
      "You read Theo's photo past the smile, found all four leaks, and scrubbed his post down to the feeling.",
      "You sorted nine crumbs into three piles: harmless opinions, security answers dressed up as fun, and the ones that say where and when.",
      "You starved the nest in the right order: the where and when first, then every post checked, location tags off, private, and a handle for each app.",
    ],
    text: "That's PACKRAT's scrapbook left empty, Agent. You read the photo, sorted the crumbs, and starved the nest in the right order. He can only keep what's left lying out. Extension done.",
    voice: "/audio/wren/m04-ext-debrief.mp3",
  },
};
