/* Case 003 Extension: The Long Night (Cyber Explorers, ages 9-13).
 *
 * Optional, about 18 minutes, offered once Case 003 (The Guessing Game) is
 * closed. SKELETON KEY's rig starts a long night aimed at Priya, a volunteer
 * who asked ARC to check her passwords first. As in the case, the learner
 * WATCHES and READS the rig, never runs it, and the check is one Priya said
 * yes to. Entirely new evidence, a step harder than the case, and ONLY the
 * case's own skills:
 *   - how the rig guesses: a list, most common first (words, names, years,
 *     keyboard rows, swaps such as 3 for e);
 *   - the ingredients you hand it: anything on your profile is a clue;
 *   - length beats clever: every extra character multiplies its work;
 *   - three or four random words: long, unguessable, easy to picture, and
 *     never a famous line;
 *   - one key, every door: a reused password is a master key, and email is
 *     the master door, so it is saved first;
 *   - lock every door: random words, a different key per door, a password
 *     manager, two-step login.
 * Everything is pretend. No real brands: GameHub is the course's own, and
 * Northgate Rovers and the Retro Racers forum are made up.
 *
 * FACT TABLE (every stage, hint and debrief line is written from this):
 *   Priya's profile: her cat Pepper in nearly every photo; a birthday post
 *   says she was born in 2014; her banner says she supports Northgate Rovers.
 *   Stage 1, nine passwords: Pepper2014, Priya2014!, P3pp3r!, NorthgateRovers1,
 *   qwertyuiop (ten characters, the top row of keys), Pepper-Rovers-2014
 *   (the rig would guess all six); lantern-pebble-orbit-fig,
 *   copperwhistlegardenmoth, velvet-anchor-mango-drift (make it work).
 *   Stage 2, four duels, in this order: Xq7#vR! (7) v harbourlampsticktoffee
 *   (22); kettle-orbit-plum-sail v P@ssw0rd2014!; Priya-Pepper-Rovers v
 *   mango-lantern-cliff (both 19); badger-quilt-ember-stone (24) v
 *   shine-on-shine-on-tonight (25, the chorus of a hit song everyone knows).
 *   Stage 3: the Retro Racers forum was broken into and its member passwords
 *   copied. Priya used the same password for the forum, her email and
 *   GameHub. The six weak ones from stage 1 still need changing
 *   too. She can fix one before tea: her email first, with four random words;
 *   then GameHub, the forum and the six weak ones each get their own; a
 *   password manager;
 *   two-step login on her email.
 *
 * WREN says the briefing, each stage's instruction and the closing line,
 * word for word as written here (scripts/wren-voice-scripts/mission03ext.mjs),
 * and every piece of answer feedback and each debrief question (voice.ts
 * builds those lines from this file; content.test.ts checks them against the
 * script). Spoken text follows scripts/lint-wren-voice-scripts.mjs: no quote
 * marks, no symbols, no capitals for stress, short sentences, and no
 * password written out where she would have to say it. */

import type { ExplorersExtension } from "./types";

const PROFILE = {
  title: "Priya's profile, as the rig sees it",
  lines: ["Name: Priya", "Her cat Pepper is in nearly every photo", "A birthday post says she was born in 2014", "Her banner says she supports Northgate Rovers"],
};

export const CASE03_EXTENSION: ExplorersExtension = {
  caseNo: 3,
  caseId: "explorers-m03",
  title: "The Long Night",
  minutes: 18,
  solidify: "Sneakier passwords, key against key duels and a leak to lock down. The same skills as the case, a step harder.",
  skills: [
    "How the rig guesses, and the clues you hand it",
    "Length beats clever, and random words hold",
    "One key per door, and the plan to lock every door",
  ],

  briefing: {
    text: "Welcome back, Agent. You closed The Guessing Game, but SKELETON KEY has started a long night. His rig is aimed at Priya, a volunteer who asked ARC to check her passwords before he does. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",
    voice: "/audio/wren/m03-ext-briefing.mp3",
    plan: [
      "Read the rig's list: sort Priya's passwords, using what her profile gives away.",
      "Key against key: pick the key that makes the rig work longer, and say why.",
      "Lock every door: help Priya after a leak, one step at a time.",
    ],
  },

  stages: [
    /* --------------------------------------------- stage 1: read the rig's list */
    {
      kind: "sort",
      id: "list",
      title: "Read the rig's list",
      minutes: 5,
      instruction:
        "Priya said yes to an ARC check. Her profile is on screen, because the rig reads it too. Sort each of her passwords. Would the rig guess it, or does it make the rig work?",
      voice: "/audio/wren/m03-ext-s1.mp3",
      context: PROFILE,
      noun: "passwords",
      bins: [
        { id: "guess", label: "The rig would guess it", hint: "on its list, or about Priya" },
        { id: "work", label: "Makes the rig work", hint: "long, random, about nothing" },
      ],
      items: [
        {
          id: "pepper",
          text: "Pepper2014",
          mono: true,
          bin: "guess",
          why: "Her cat and her birth year, and both are on her profile. The rig feeds her life straight into its guesses.",
          hint: "Look again. Check each part against her profile. Is any of it a secret?",
        },
        {
          id: "priya",
          text: "Priya2014!",
          mono: true,
          bin: "guess",
          why: "A name, a year and an exclamation mark. That's the rig's favourite shape, and it falls in under a second.",
          hint: "Look again. Her name, a year and a symbol on the end. Where have you seen that shape before?",
        },
        {
          id: "swap",
          text: "P3pp3r!",
          mono: true,
          bin: "guess",
          why: "Swapping e for 3 doesn't fool it. The rig knows every swap, and underneath it's still her cat's name.",
          hint: "Look again. Read it without the swaps. What word is hiding in there?",
        },
        {
          id: "rovers",
          text: "NorthgateRovers1",
          mono: true,
          bin: "guess",
          why: "Her team, straight off her banner, with a 1 on the end. The rig has lists of teams, and it has her profile too.",
          hint: "Look again. Where have you just seen those words?",
        },
        {
          id: "keys",
          text: "qwertyuiop",
          mono: true,
          bin: "guess",
          why: "It's ten characters long, but it's just the top row of keys. The rig knows every keyboard row by heart.",
          hint: "Look again. Picture a keyboard. Where do those letters sit?",
        },
        {
          id: "mix",
          text: "Pepper-Rovers-2014",
          mono: true,
          bin: "guess",
          why: "It's long, but every part of it is on her profile. Long only helps when the words are random.",
          hint: "Look again. It's long, but where did each part come from?",
        },
        {
          id: "random4",
          text: "lantern-pebble-orbit-fig",
          mono: true,
          bin: "work",
          why: "Four random words with nothing to do with Priya. They're on no list, so the rig would grind for centuries.",
          hint: "Look again. Are any of these words about Priya, or on a list of common passwords?",
        },
        {
          id: "long",
          text: "copperwhistlegardenmoth",
          mono: true,
          bin: "work",
          why: "Long, random and about nothing. There's nothing on her profile for the rig to grab.",
          hint: "Look again. Is there anything about Priya in it at all?",
        },
        {
          id: "drift",
          text: "velvet-anchor-mango-drift",
          mono: true,
          bin: "work",
          why: "Random words, not about her and not a famous line. That length makes the rig sweat.",
          hint: "Look again. Is any part of it a clue from her profile?",
        },
      ],
      solved:
        "Six would fall to the rig, and three make it work. Every weak one was on its list or built from her profile. Long, random and about nothing is what holds.",
    },

    /* --------------------------------------------- stage 2: key against key */
    {
      kind: "verdict",
      id: "duels",
      title: "Key against key",
      minutes: 5,
      instruction:
        "Now for some duels. Each one puts two of Priya's ideas for a new password side by side. Pick the one that makes the rig work longer, then pick the reason why.",
      voice: "/audio/wren/m03-ext-s2.mp3",
      context: PROFILE,
      noun: "duel",
      ask: "Which key makes the rig work longer?",
      right: "Right. Now, why?",
      items: [
        {
          id: "length",
          choices: [
            { text: "Xq7#vR!", mono: true },
            { text: "harbourlampsticktoffee", correct: true, mono: true },
          ],
          hint: "Not quite. Don't be fooled by how clever a key looks. Count the characters in each one.",
          reasons: [
            { text: "Symbols make a key weaker, so the short one falls first", why: "Symbols don't make a key weaker. They just add far less than length does." },
            { text: "Every extra character multiplies the rig's work", correct: true, why: "Right. Seven clever characters fall fast. Twenty-two plain letters bury the rig for centuries." },
            { text: "Lowercase letters are harder for the rig than capitals", why: "Capitals or not makes little difference. It's the length that slows the rig down." },
            { text: "Real words always beat random letters and symbols", why: "Not always. Real words in a famous line are on the list. These ones are random, and there are lots of them." },
          ],
        },
        {
          id: "swaps",
          choices: [
            { text: "kettle-orbit-plum-sail", correct: true, mono: true },
            { text: "P@ssw0rd2014!", mono: true },
          ],
          hint: "Not quite. Read each key the way the rig does, swaps and all.",
          reasons: [
            { text: "Hyphens are always stronger than symbols like @", why: "Hyphens aren't magic. What matters is what the rig can guess, and how long the key is." },
            { text: "The other one has a year in it, and years are hard to guess", why: "Years are some of the first things the rig tries. They make a key weaker, not stronger." },
            { text: "This one has no capital letters for the rig to find", why: "Capitals barely slow the rig. The real story is in the other key." },
            { text: "The other one is just password, with swaps the rig knows", correct: true, why: "Right. Under the swaps, it's still the word password, which sits right at the top of the rig's list." },
          ],
        },
        {
          id: "profile",
          choices: [
            { text: "Priya-Pepper-Rovers", mono: true },
            { text: "mango-lantern-cliff", correct: true, mono: true },
          ],
          hint: "Not quite. They're the same length, so check both against Priya's profile.",
          reasons: [
            { text: "Every word in the other one is on Priya's profile", correct: true, why: "Right. Her name, her cat and her team are all clues she has posted. The rig feeds them straight in." },
            { text: "The other one would take too long to type", why: "Typing time doesn't matter to the rig. Where the words came from does." },
            { text: "Capital letters make the other one easier to guess", why: "Capitals barely matter either way. The words themselves are the giveaway." },
            { text: "Fruit words are always the safest choice", why: "Mango is safe here because it's random, not because it's a fruit." },
          ],
        },
        {
          id: "famous",
          choices: [
            { text: "badger-quilt-ember-stone", correct: true, mono: true },
            { text: "shine-on-shine-on-tonight", note: "the chorus of a hit song everyone knows", mono: true },
          ],
          hint: "Not quite. Longer isn't everything. One of the keys has a note under it. Read that before you choose.",
          reasons: [
            { text: "Repeating a word makes the other key twice as weak", why: "Repeating a word adds a little, not a lot. The bigger problem is the whole line." },
            { text: "Songs are too long to make good passwords", why: "Length isn't the problem here. The problem is that everyone knows it." },
            { text: "Famous lines are already on the rig's list", correct: true, why: "Right. A chorus everyone sings is on the list already. Random has to mean truly random." },
            { text: "Animal words make the strongest passwords", why: "Badger works because it's random, not because it's an animal." },
          ],
        },
      ],
      solved:
        "Four duels, four winners. Length beat clever symbols, swaps didn't fool the rig, her own life gave her away, and a famous line was already on the list.",
    },

    /* --------------------------------------------- stage 3: lock every door */
    {
      kind: "response",
      id: "lockdown",
      title: "Lock every door",
      minutes: 5,
      instruction:
        "Last stage, Agent. A forum Priya uses has been broken into, and she used the same password in three places. Help her lock every door, one step at a time.",
      voice: "/audio/wren/m03-ext-s3.mp3",
      friend: "Priya",
      forwarded: {
        fromName: "Retro Racers forum",
        address: "team@retroracersforum.net",
        body: "We're sorry. Our forum was broken into last night, and the list of member passwords was copied. If you used your forum password anywhere else, change it there too.",
      },
      friendSays: "I used the same password for the forum, my email and GameHub. I still need to change the six weak ones you found, too. I can only fix one before tea. Which one first?",
      steps: [
        {
          id: "first",
          prompt: "Priya can fix one account before tea. Which one first?",
          options: [
            {
              text: "The forum, because that's where the leak happened",
              outcome: "Priya fixes the forum, but SKELETON KEY has already tried her old password on her email. He's in.",
              why: "The leak started there, but the copied password works everywhere else she used it. The forum is the least of her worries now.",
            },
            {
              text: "GameHub, because losing her games would be the worst",
              outcome: "Her games are safe for now, but from her email, SKELETON KEY resets her GameHub password anyway.",
              why: "From inside her email, he could reset GameHub too. Lock the master door first.",
            },
            {
              text: "Her email, because it can reset all the others",
              correct: true,
              outcome: "Priya opens her email settings first. Once that password is changed, nobody can use her email to reset her other accounts.",
              why: "Right. Email is the master door. Save it first, then work down the list.",
            },
            {
              text: "None yet. Wait for the forum to fix things",
              outcome: "The forum fixes its own site. Meanwhile her copied password still opens her email and GameHub.",
              why: "The forum can't change her other passwords. Only Priya can, and fast.",
            },
          ],
          log: "Priya started with her email.",
        },
        {
          id: "make",
          prompt: "What should her new email password be?",
          options: [
            {
              text: "Three or four random words, nothing to do with her",
              correct: true,
              outcome: "She picks four random words, pictures them as one silly scene so she won't forget them, and saves them as her new email password.",
              why: "Yes. Long, random and about nothing, so it's on no list.",
            },
            {
              text: "Her cat's name and her birth year, with a ! on the end",
              outcome: "The rig tries her cat's name and her birth year in its very first second. Her new key falls straight away.",
              why: "Her cat and her birth year are on her profile. The rig reads those first.",
            },
            {
              text: "Her old password with clever swaps, like 3 for e",
              outcome: "The rig tries every swap of her old password straight away. It falls in minutes.",
              why: "Swaps don't fool the rig. Her new key needs to be new, long and random.",
            },
            {
              text: "A short jumble of letters, numbers and symbols",
              outcome: "However clever it looks, it's short. A rig chews through it in an afternoon.",
              why: "Short is the problem. Length beats clever.",
            },
          ],
          log: "Her email has a new password: four random words.",
        },
        {
          id: "unique",
          prompt: "Now GameHub, the forum and the six weak passwords from stage 1. What should their new passwords be?",
          options: [
            {
              text: "The same new password as her email, because it's strong",
              outcome: "A year later, one of them leaks, and that one key opens her email again.",
              why: "Even a strong key, reused, is one leak away from opening every door.",
            },
            {
              text: "Leave GameHub alone, because it wasn't the site that leaked",
              outcome: "SKELETON KEY tries her old password on GameHub. It works.",
              why: "Her old password is on his list now. Change it everywhere she used it.",
            },
            {
              text: "Her new email password with a number on the end of each",
              outcome: "The rig tries her email password with every number on the end. They all fall.",
              why: "A small change to the same key is still the same key to the rig.",
            },
            {
              text: "A different set of random words for each one",
              correct: true,
              outcome: "GameHub, the forum and the six weak ones each get their own new key. One leak can only ever open one door.",
              why: "Right. A different key for every door stops one leak spreading.",
            },
          ],
          log: "GameHub, the forum and the six weak ones each got their own random words.",
        },
        {
          id: "remember",
          prompt: "Priya says she'll never remember all these. What helps?",
          options: [
            {
              text: "A note on her phone called passwords",
              outcome: "Her little brother borrows her phone and finds the note in seconds.",
              why: "One peek and they're all gone. That's not a vault, it's a gift.",
            },
            {
              text: "A password manager, so she only remembers one",
              correct: true,
              outcome: "The manager keeps every key safe behind one strong key that only Priya knows.",
              why: "Yes. A manager remembers them all, so she only has to remember one.",
            },
            {
              text: "A sticky note on the side of her computer screen",
              outcome: "A friend at a sleepover reads it out loud.",
              why: "Anyone walking past can read it. A manager locks them all away.",
            },
            {
              text: "Go back to one password for everything",
              outcome: "It's easy to remember, and one leak opens every door again.",
              why: "That's the problem she just fixed. One key for each door.",
            },
          ],
          log: "A password manager now remembers them all.",
        },
        {
          id: "second",
          prompt: "One more lock for her email. What should she turn on?",
          options: [
            {
              text: "Nothing more, a strong password is enough",
              outcome: "Her password is strong, but if it ever leaks, it's the only lock on the door.",
              why: "A second lock means a leaked password still isn't enough to get in.",
            },
            {
              text: "A ! on the end of her new password",
              outcome: "The rig adds a ! to every guess anyway. Nothing changes.",
              why: "An exclamation mark is decoration, not a second lock.",
            },
            {
              text: "Two-step login, so a guess isn't enough",
              correct: true,
              outcome: "Now signing in needs a code sent to her phone too. A guessed password alone can't get in.",
              why: "Right. And nobody real will ever ask her for that code.",
            },
            {
              text: "A copy of her password on a backup account",
              outcome: "Now the same key sits on two doors, and one leak opens both.",
              why: "A second lock means a second code, not a second copy.",
            },
          ],
          log: "Two-step login is on for her email.",
        },
      ],
      solved:
        "Every door is locked. Email first, long random words, the six weak ones changed, a different key for each door, a manager to remember them and a second lock on top. SKELETON KEY's rig has nothing left to guess.",
    },
  ],

  /* Shown in this order, never shuffled. The right one sits fourth, second,
   * first, third and second; content.test.ts keeps it varied. */
  reflection: [
    {
      q: "One of Priya's passwords was ten characters long, but it was just the top row of her keyboard. Why would the rig still guess it?",
      skill: "How the rig guesses",
      options: [
        { text: "Ten characters is far too short for any password", reason: "Ten characters can help. But a row of keys is a pattern the rig already knows." },
        { text: "It doesn't have a capital letter in it", reason: "A capital wouldn't save it. The rig knows every keyboard row by heart." },
        { text: "It isn't a real word, so the rig tries it first", reason: "Not being a word usually helps. This one is a keyboard row the rig already has." },
        { text: "It's a row of keys, and the rig knows every row", correct: true, reason: "Right. The rig works down a list, and keyboard rows sit near the top." },
      ],
    },
    {
      q: "Priya's cat and her birth year made one of her weakest passwords. Why was it so easy for the rig?",
      skill: "The clues you hand it",
      options: [
        { text: "It was only ten characters long", reason: "Length matters, but the bigger problem is where the parts came from." },
        { text: "Both were clues she had already posted", correct: true, reason: "Right. Her cat is in her photos and her birth year is in a birthday post. Nothing in it was secret." },
        { text: "Pets' names are not allowed in passwords", reason: "Nothing is banned. A pet's name is just easy to find." },
        { text: "It didn't have an exclamation mark", reason: "An exclamation mark wouldn't save it. The rig adds one to its guesses anyway." },
      ],
    },
    {
      q: "In the first duel, why did the long plain key beat the short one full of symbols?",
      skill: "Length beats clever",
      options: [
        { text: "Every extra character multiplies the rig's work", correct: true, reason: "Right. Length is the real lever, not clever symbols." },
        { text: "Symbols make a key weaker, so the short one lost", reason: "Symbols don't weaken a key. They just add far less than length does." },
        { text: "The rig can't guess keys without capitals", reason: "The rig guesses everything. The short key was just much quicker to reach." },
        { text: "Plain letters are always harder to guess", reason: "Not on their own. It was the length that buried the rig." },
      ],
    },
    {
      q: "Why didn't the line from the hit song make a good passphrase, even though it was long?",
      skill: "Random words",
      options: [
        { text: "Song words are too hard to type quickly", reason: "Typing speed doesn't matter to the rig. Everyone knowing the words does." },
        { text: "A passphrase must never repeat a word", reason: "Repeating isn't banned. The real problem is that the whole line is famous." },
        { text: "Famous lines are already on the rig's list", correct: true, reason: "Right. A chorus everyone sings is one of the first things it tries. Random has to mean truly random." },
        { text: "The hyphens in it made it easy for the rig to crack", reason: "Hyphens are fine. The other key had them too, and it held." },
      ],
    },
    {
      q: "Why did Priya fix her email before GameHub and the forum?",
      skill: "One key, every door",
      options: [
        { text: "Her email had the oldest password", reason: "Age doesn't matter. What her email can do does." },
        { text: "Her email can reset all her other passwords", correct: true, reason: "Right. The forgot password button sends a reset link to her email. Own the email, and you own everything." },
        { text: "The forum had already fixed its own leak", reason: "The forum fixing its site doesn't change her other passwords. Her email was the biggest risk." },
        { text: "GameHub would warn her if anything went wrong", reason: "Waiting for a warning gives SKELETON KEY time. The master door comes first." },
      ],
    },
  ],

  debrief: {
    proved: [
      "You read the rig's list: common shapes, swaps, keyboard rows and every clue Priya's profile gave away.",
      "You settled four duels: length beats clever, swaps don't fool the rig, and famous lines are already on the list.",
      "You locked every door in the right order: email first, random words, the six weak ones changed, a key for each door, a manager and a second lock.",
    ],
    text: "That's the long night over, Agent. You read the rig's list, settled every duel, and locked every one of Priya's doors. SKELETON KEY has nothing left to guess. Extension done.",
    voice: "/audio/wren/m03-ext-debrief.mp3",
  },
};
