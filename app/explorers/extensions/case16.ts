/* Case 016 Extension: Off the Market (Cyber Explorers, ages 10-13).
 *
 * Optional, about 15 minutes, offered once Case 016 (Data Brokers) is
 * closed. PACKRAT is shopping again, and Jamie's trail is on his list.
 * Jamie asked ARC to run the collector's check on his trail, so as in the
 * case the audit runs with his say-so. Entirely new evidence, a step harder
 * than the case, and ONLY the skills of this case and the ones before it:
 *   - free apps sell what you do: "allow tracking?" means "can we log what
 *     you do and sell it?"; saying no costs nothing, the app still works,
 *     and you don't have to delete everything (trade on your own terms);
 *   - spy on your own trail: find the clues a collector would link. A name
 *     is one thread, not the only one (Case 004's crumbs, aimed at you);
 *   - the value is in the links: cut them (different names, photos and
 *     bios, close dead accounts properly with a parent, take down dates);
 *     forgetting or going silent cuts nothing; leave good tracks on purpose;
 *     check twice a year.
 * Everything is pretend. Jamie and every app, name and post here are made up.
 *
 * FACT TABLE (every stage, hint and debrief line is written from this):
 *   Jamie, Year 8, has a new phone.
 *   Stage 1, three prompts. A free puzzle game asks to track his activity
 *   across other apps and websites: ask it not to track, then play. A free
 *   drawing app's sign-up form has a box already ticked, share my activity
 *   with our partners: untick it, then sign up. His favourite game, played
 *   for two years, has a switch, share my play data with partners, on:
 *   switch it off and keep playing.
 *   Stage 2, doc 1, three public profiles with three different names
 *   (orbit_fox, lanerunner, quietcomet). Links 3: the same profile photo on
 *   all three (him holding a trophy); the same bio on all three (Year 8,
 *   swims, loves rockets); a post on one app, thirteen today, with the date.
 *   Links nothing 3: the different names, a racing game score, a forum
 *   question about a hard level. Doc 2, an old video app account, last used
 *   at nine. Still useful 3: still public; a profile photo of the same
 *   trophy; a location tag on every post from his old street. Harmless 2:
 *   posts about his favourite cartoon, a drawing of a rocket.
 *   Stage 3, nine moves. Cuts a link 4: a different photo on each app, a
 *   different bio on each app, close the old account with a parent's help,
 *   take down the birthday post. A good track 2: his science fair rocket
 *   with the location tag off, the coding club game he built. Does nothing
 *   3: forget the old account's password, delete the racing score post,
 *   stop posting but change nothing else.
 *
 * WREN says the briefing, each stage's instruction and the closing line,
 * word for word as written here (scripts/wren-voice-scripts/mission16ext.mjs),
 * and every piece of answer feedback and each debrief question (voice.ts
 * builds those lines from this file; content.test.ts checks them against the
 * script). Spoken text follows scripts/lint-wren-voice-scripts.mjs: no quote
 * marks, no handles or symbols, no capitals for stress, short sentences, and
 * no spoken line opens on a name. */

import type { ExplorersExtension } from "./types";

export const CASE16_EXTENSION: ExplorersExtension = {
  caseNo: 16,
  caseId: "explorers-m16",
  title: "Off the Market",
  minutes: 15,
  solidify: "Three apps that want your habits, a trail to check the way a collector would, and nine clean-up moves to sort. The same skills as the case, a step harder.",
  skills: [
    "Free apps sell what you do: say no, and keep playing",
    "Check your own trail: a name is one thread, not the only one",
    "The value is in the links: cut them, and leave good tracks on purpose",
  ],

  briefing: {
    text: "Welcome back, Agent. You closed Data Brokers, but PACKRAT is shopping again, and Jamie's trail is on his list. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",
    voice: "/audio/wren/m16-ext-briefing.mp3",
    plan: [
      "Read the small print: three apps want something from Jamie. Make the smart call, then say why.",
      "Audit the trail: tap every clue a collector would use to link Jamie up.",
      "Cut the links: sort nine moves. Does each one cut a link, leave a good track, or do nothing?",
    ],
  },

  stages: [
    /* --------------------------------------------- stage 1: read the small print */
    {
      kind: "verdict",
      id: "prompts",
      title: "Read the small print",
      minutes: 4,
      instruction:
        "First, the small print. Jamie has a new phone, and three apps want something from him. Make the smart call on each one, then pick the reason why.",
      voice: "/audio/wren/m16-ext-s1.mp3",
      noun: "prompt",
      ask: "What's the smart call?",
      right: "Right. Now, why?",
      items: [
        {
          id: "track",
          evidence: {
            meta: "A FREE PUZZLE GAME · the first time he opens it",
            text: "Allow this game to track your activity across other apps and websites? It helps us make the game better for you!",
          },
          choices: [
            { text: "Allow it, that's only fair, the game is free" },
            { text: "Ask it not to track, then play", correct: true },
            { text: "Delete every free app he has" },
          ],
          hint: "Not quite. Remember the case. He doesn't have to hide, and he doesn't have to hand his habits over either.",
          reasons: [
            { text: "The game still works without the tracking", correct: true, why: "Right. Saying no costs him nothing. The game still runs, and one more page goes missing from his file." },
            { text: "Tracking only helps the game run faster", why: "Tracking watches what he does in other apps. That's for selling, not for speed." },
            { text: "Every free game is a scam", why: "Not every one. He can play free games. He just doesn't have to hand over his habits." },
            { text: "Saying no would wipe all of his saved levels", why: "It wouldn't. His levels stay. Only the watching stops." },
          ],
        },
        {
          id: "partners",
          evidence: {
            meta: "SIGN-UP FORM · a free drawing app",
            text: "At the bottom of the form, a box is already ticked: Share my activity with our partners, for offers I might like.",
          },
          choices: [
            { text: "Leave it ticked, the app set it up that way" },
            { text: "Untick the box, then sign up as normal", correct: true },
            { text: "Give up on the drawing app altogether" },
          ],
          hint: "Not quite. A box someone else ticked is still his choice. Read what it shares, and who gets it.",
          reasons: [
            { text: "Ready-ticked boxes have to be left as they are", why: "Nothing makes him leave it ticked. A box ticked for him is the app hoping he won't read it." },
            { text: "Offers he might like are always worth having", why: "The offers are the bait. What really gets shared is everything he does in the app." },
            { text: "Unticking it stops the drawing app from working", why: "The app works either way. Only the sharing stops." },
            { text: "Partners are buyers, and his activity is sold", correct: true, why: "Right. Partners are collectors by another name. Unticking the box keeps his activity off the market." },
          ],
        },
        {
          id: "switch",
          evidence: {
            meta: "PRIVACY SETTINGS · his favourite game",
            text: "He's played it for two years. One switch reads: Share my play data with partners. It's on.",
          },
          choices: [
            { text: "Switch it off, and keep playing", correct: true },
            { text: "Delete the game, and start again on a new one" },
            { text: "Leave it, the data's gone" },
          ],
          hint: "Not quite. Two years is a lot. But think about his file from today onwards.",
          reasons: [
            { text: "Old data can be called back from the buyers", why: "It can't. Switching it off stops new pages, not old ones. That's still worth doing." },
            { text: "It keeps sharing for as long as it's on", correct: true, why: "Right. What's gone is gone. But from the day it's off, the file stops growing, and he keeps his game." },
            { text: "A brand new game would never share anything at all", why: "A new game can ask the same thing. Checking the settings beats starting over." },
            { text: "Switching it off deletes his account", why: "It doesn't. The game carries on. Only the sharing stops." },
          ],
        },
      ],
      solved:
        "Three prompts, three smart calls. No to tracking, the ready-ticked box unticked, and the sharing switch off. And he didn't give up a single app. That's trading on his own terms.",
    },

    /* --------------------------------------------- stage 2: audit the trail */
    {
      kind: "spot",
      id: "audit",
      title: "Audit the trail",
      minutes: 5,
      instruction:
        "Now the check analysts run on themselves. Jamie asked you to look at his trail the way a collector would. Tap every clue a collector would use to link it all up.",
      voice: "/audio/wren/m16-ext-s2.mp3",
      docs: [
        {
          id: "profiles",
          app: "PUBLIC PROFILES · 3 APPS",
          from: "Jamie, Year 8",
          ask: "He already uses a different name on each app. Tap every clue that still links the three into one person.",
          tellLabel: "Links him",
          fineLabel: "Links nothing",
          lines: [
            { id: "names", text: "Three different names: orbit_fox, lanerunner and quietcomet", why: "That part's done right. Different names cut the biggest thread of all." },
            { id: "photo", text: "The same profile photo on all three: him holding a trophy", tell: true, why: "Different names, same face. A photo links accounts just as well as a name does." },
            { id: "score", text: "A top score on a racing game", why: "A score is trivia. Nobody bids on a racing record." },
            { id: "bio", text: "The same bio on all three: Year 8, swims, loves rockets", tell: true, why: "Word for word the same. A collector matches that line in seconds." },
            { id: "forum", text: "A question in a forum about a hard level", why: "A question about a game gives a buyer nothing to use." },
            { id: "birthday", text: "A post on one app: thirteen today, with the date", tell: true, why: "His birthday, with the date. Collectors use it to match files, and reset questions ask for it." },
          ],
          done: "Three links: the same photo, the same bio, and a birthday with the date. Different names weren't enough. Now his oldest account.",
        },
        {
          id: "old",
          app: "OLD ACCOUNT · A VIDEO APP",
          from: "last used when he was nine",
          ask: "Nobody has logged in for years. Tap every clue a collector could still use.",
          tellLabel: "Still useful",
          fineLabel: "Harmless",
          lines: [
            { id: "public", text: "Still public, for anyone to read", tell: true, why: "A dead door nobody watches, except collectors. Public means collectable." },
            { id: "cartoon", text: "Posts about his favourite cartoon", why: "Old opinions about a cartoon. A buyer can't do anything with those." },
            { id: "trophy", text: "A profile photo of the same trophy", tell: true, why: "The same trophy as his new apps. That one photo ties the dead door to the live ones." },
            { id: "rocket", text: "A drawing of a rocket he made", why: "A drawing on its own links nothing. That's just a nine-year-old being proud." },
            { id: "tags", text: "A location tag on every post, from his old street", tell: true, why: "Years of map pins. Linked to the rest, they say where he grew up." },
          ],
        },
      ],
      solved:
        "Three more: the account is public, the same trophy links it to the new ones, and every post carries a map pin. That's his file, mapped. Now we shrink it.",
    },

    /* --------------------------------------------- stage 3: cut the links */
    {
      kind: "sort",
      id: "cuts",
      title: "Cut the links",
      minutes: 5,
      instruction:
        "Last stage, Agent. Here are nine moves Jamie could make. Sort each one. Does it cut a link, leave a good track, or do nothing to the file?",
      voice: "/audio/wren/m16-ext-s3.mp3",
      context: {
        title: "What your audit found",
        lines: [
          "The same trophy photo on all three apps, and on the old account.",
          "The same bio, word for word, on all three apps.",
          "A birthday post, with the date on it.",
          "The old account: still public, with a location tag on every post.",
        ],
      },
      noun: "moves",
      bins: [
        { id: "cut", label: "Cuts a link", hint: "the file falls apart" },
        { id: "good", label: "A good track", hint: "his story, on purpose" },
        { id: "none", label: "Does nothing", hint: "the links stay" },
      ],
      items: [
        {
          id: "photos",
          meta: "PROFILE PHOTOS",
          text: "A different profile photo on each app",
          bin: "cut",
          why: "That's the photo thread cut. The three apps stop pointing at one face.",
          hint: "Look at the audit again. What was the same on every app?",
        },
        {
          id: "bios",
          meta: "BIOS",
          text: "A different bio on each app, with no year group in any of them",
          bin: "cut",
          why: "No more matching line. A collector can't stitch the apps together by the bio.",
          hint: "Check what the audit found on all three apps, word for word.",
        },
        {
          id: "close",
          meta: "THE OLD ACCOUNT",
          text: "Close it properly, with a parent's help",
          bin: "cut",
          why: "Every closed account is a page torn out of his file. The dead door, shut.",
          hint: "Think about what the old account was still doing, years later.",
        },
        {
          id: "date",
          meta: "THE BIRTHDAY POST",
          text: "Take down the post with the date on it",
          bin: "cut",
          why: "The date goes. Collectors lose a match, and reset questions lose an answer.",
          hint: "Look at what the birthday post gave away.",
        },
        {
          id: "forget",
          meta: "THE OLD ACCOUNT",
          text: "Forget its password, and leave it be",
          bin: "none",
          why: "Forgotten isn't closed. It's still public, still linked, still collectable.",
          hint: "Is the old account any less public after this?",
        },
        {
          id: "score",
          meta: "THE RACING SCORE",
          text: "Delete the post with his top score",
          bin: "none",
          why: "The score was never a link. Deleting it leaves every thread where it was.",
          hint: "Did the audit flag the score at all?",
        },
        {
          id: "silent",
          meta: "FROM NOW ON",
          text: "Stop posting anything, but change nothing else",
          bin: "none",
          why: "Silence doesn't cut a thing. The old links stay, and his trail says nothing for him.",
          hint: "Look at the audit. Would any of those links change?",
        },
        {
          id: "rocket",
          meta: "A NEW POST",
          text: "His science fair rocket, with the location tag off",
          bin: "good",
          why: "A good track, on purpose. Something he's proud of, with no map pin attached.",
          hint: "Not every move is about cutting. What does this one add to his trail?",
        },
        {
          id: "game",
          meta: "A NEW POST",
          text: "The game he built at coding club, shared on his profile",
          bin: "good",
          why: "Projects and wins he's proud of. That's the story he wants people to read.",
          hint: "This one adds something. Is it a clue, or a story he'd choose to tell?",
        },
      ],
      solved:
        "Sorted. Four links cut, two good tracks left on purpose, and three moves that changed nothing. The file falls apart, and the trail tells his story. Run this check twice a year, Agent.",
    },
  ],

  /* Shown in this order, never shuffled. The right one sits second, first,
   * fourth, third and second; content.test.ts keeps it varied. */
  reflection: [
    {
      q: "The puzzle game still worked after he said no. So what was the tracking for?",
      skill: "Free apps sell what you do",
      options: [
        { text: "Making the puzzles load faster on his new phone", reason: "Speed has nothing to do with it. The game ran fine without it." },
        { text: "Logging what he does, so it can be sold", correct: true, reason: "Right. Free apps sell what you do. Saying no kept his habits off the market." },
        { text: "Fixing bugs in his other apps", reason: "It watches other apps. It doesn't fix them." },
        { text: "Keeping his high scores safe", reason: "His scores were safe either way. Tracking is about his habits." },
      ],
    },
    {
      q: "His names were all different. Why could a collector still link his apps?",
      skill: "A name is one thread",
      options: [
        { text: "The same photo and bio matched them up", correct: true, reason: "Right. A name is one thread, not the only one. A face and a line of text link just as well." },
        { text: "Collectors can see through any username at all", reason: "They can't. Different names did cut that thread. Other things were still the same." },
        { text: "All three apps were made by one company", reason: "Nothing says so. The match came from his own photo and bio." },
        { text: "He used the same password everywhere", reason: "Passwords aren't public. The links were things anyone could see." },
      ],
    },
    {
      q: "Why close the old account, instead of just forgetting about it?",
      skill: "Close dead doors",
      options: [
        { text: "Old accounts delete themselves after a year", reason: "They don't. His was still there, years later." },
        { text: "Closing it brings all his old videos back", reason: "It doesn't bring anything back. It stops the account feeding his file." },
        { text: "Forgetting the password makes the account stronger", reason: "A forgotten password doesn't lock anything away. The account stays public." },
        { text: "A forgotten account stays public and linked", correct: true, reason: "Right. Forgotten isn't closed. A dead door keeps feeding the file until it's shut." },
      ],
    },
    {
      q: "Why post the rocket project, instead of posting nothing at all?",
      skill: "Leave good tracks",
      options: [
        { text: "Posting nothing at all looks really suspicious", reason: "That isn't it. An empty trail just says nothing for him." },
        { text: "Collectors ignore anyone who posts projects", reason: "They don't ignore anyone. The point is what his trail says." },
        { text: "His trail tells the story he chooses", correct: true, reason: "Right. Schools, clubs, future Jamie. The trail talks, so make it say what he picks." },
        { text: "New posts shrink the file", reason: "Posts don't shrink files. Cutting links does. Good tracks are about the story." },
      ],
    },
    {
      q: "Deleting the racing score changed nothing. Why did cutting links matter so much more?",
      skill: "The value is in the links",
      options: [
        { text: "Scores are always hidden", reason: "The score was public. It just isn't worth anything to a buyer." },
        { text: "A file is worth what ties it together", correct: true, reason: "Right. Linked crumbs are a person. Unlinked scraps could be anyone." },
        { text: "Links take collectors much longer to find than posts", reason: "Links are what collectors look for first. That's why cutting them works." },
        { text: "Deleting posts is against the app's rules", reason: "It's allowed. It just doesn't help when the post was never a link." },
      ],
    },
  ],

  debrief: {
    proved: [
      "You read three prompts and kept Jamie's habits off the market, without giving up a single app.",
      "You checked his trail like a collector and found the six clues that still linked him up.",
      "You sorted nine moves: four links cut, two good tracks left on purpose, and three that changed nothing.",
    ],
    text: "File shrunk, Agent. You read the small print, ran the collector's check, and cut every link that made the file worth anything. PACKRAT can bid all he likes. What's left could be anyone. Extension done.",
    voice: "/audio/wren/m16-ext-debrief.mp3",
  },
};
