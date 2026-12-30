/**
 * WREN's spoken scripts for the Case 03 extension ("The Long Night"),
 * separate from the on-screen text in app/explorers/extensions/case03.ts.
 * Same standard as mission01ext.mjs: one [tag] at the start by role, complete
 * sentences, and the SAME words as the screen. Every piece of answer feedback
 * and each debrief question is spoken too; those lines are built from the
 * content by app/explorers/extensions/voice.ts, and content.test.ts checks
 * every one here word for word, and that its clip is recorded.
 *
 * Record: node --env-file=.env.local scripts/generate-explorers-wren-mission.mjs 03ext --takes 3
 * (add --only <clip> or --skip <clip,clip> to leave signed-off clips alone)
 */
export const mission03extVoiceScripts = {
  "/audio/wren/m03-ext-briefing.mp3":
    "[warm] Welcome back, Agent. You closed The Guessing Game, but SKELETON KEY has started a long night. His rig is aimed at Priya, a volunteer who asked ARC to check her passwords before he does. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",

  "/audio/wren/m03-ext-s1.mp3":
    "[warm] Priya said yes to an ARC check. Her profile is on screen, because the rig reads it too. Sort each of her passwords. Would the rig guess it, or does it make the rig work?",

  "/audio/wren/m03-ext-s2.mp3":
    "[warm] Now for some duels. Each one puts two of Priya's ideas for a new password side by side. Pick the one that makes the rig work longer, then pick the reason why.",

  "/audio/wren/m03-ext-s3.mp3":
    "[warm] Last stage, Agent. A forum Priya uses has been broken into, and she used the same password in three places. Help her lock every door, one step at a time.",

  "/audio/wren/m03-ext-debrief.mp3":
    "[proud] That's the long night over, Agent. You read the rig's list, settled every duel, and locked every one of Priya's doors. SKELETON KEY has nothing left to guess. Extension done.",

  // Stage 1, read the rig's list (one pile each): every piece of feedback, then the closing line
  "/audio/wren/m03-ext-s1-pepper.mp3":
    "[warm] Her cat and her birth year, and both are on her profile. The rig feeds her life straight into its guesses.",
  "/audio/wren/m03-ext-s1-pepper-hint.mp3":
    "[warm] Look again. Check each part against her profile. Is any of it a secret?",
  "/audio/wren/m03-ext-s1-priya.mp3":
    "[warm] A name, a year and an exclamation mark. That's the rig's favourite shape, and it falls in under a second.",
  "/audio/wren/m03-ext-s1-priya-hint.mp3":
    "[warm] Look again. Her name, a year and a symbol on the end. Where have you seen that shape before?",
  "/audio/wren/m03-ext-s1-swap.mp3":
    "[warm] Swapping e for 3 doesn't fool it. The rig knows every swap, and underneath it's still her cat's name.",
  "/audio/wren/m03-ext-s1-swap-hint.mp3":
    "[warm] Look again. Read it without the swaps. What word is hiding in there?",
  "/audio/wren/m03-ext-s1-rovers.mp3":
    "[warm] Her team, straight off her banner, with a 1 on the end. The rig has lists of teams, and it has her profile too.",
  "/audio/wren/m03-ext-s1-rovers-hint.mp3":
    "[warm] Look again. Where have you just seen those words?",
  "/audio/wren/m03-ext-s1-keys.mp3":
    "[warm] It's ten characters long, but it's just the top row of keys. The rig knows every keyboard row by heart.",
  "/audio/wren/m03-ext-s1-keys-hint.mp3":
    "[warm] Look again. Picture a keyboard. Where do those letters sit?",
  "/audio/wren/m03-ext-s1-mix.mp3":
    "[warm] It's long, but every part of it is on her profile. Long only helps when the words are random.",
  "/audio/wren/m03-ext-s1-mix-hint.mp3":
    "[warm] Look again. It's long, but where did each part come from?",
  "/audio/wren/m03-ext-s1-random4.mp3":
    "[warm] Four random words with nothing to do with Priya. They're on no list, so the rig would grind for centuries.",
  "/audio/wren/m03-ext-s1-random4-hint.mp3":
    "[warm] Look again. Are any of these words about Priya, or on a list of common passwords?",
  "/audio/wren/m03-ext-s1-long.mp3":
    "[warm] Long, random and about nothing. There's nothing on her profile for the rig to grab.",
  "/audio/wren/m03-ext-s1-long-hint.mp3":
    "[warm] Look again. Is there anything about Priya in it at all?",
  "/audio/wren/m03-ext-s1-drift.mp3":
    "[warm] Random words, not about her and not a famous line. That length makes the rig sweat.",
  "/audio/wren/m03-ext-s1-drift-hint.mp3":
    "[warm] Look again. Is any part of it a clue from her profile?",
  "/audio/wren/m03-ext-s1-solved.mp3":
    "[warm] Six would fall to the rig, and three make it work. Every weak one was on its list or built from her profile. Long, random and about nothing is what holds.",

  // Stage 2, key against key (the call, then why): every piece of feedback, then the closing line
  "/audio/wren/m03-ext-s2-yes.mp3":
    "[warm] Right. Now, why?",
  "/audio/wren/m03-ext-s2-length-no.mp3":
    "[warm] Not quite. Don't be fooled by how clever a key looks. Count the characters in each one.",
  "/audio/wren/m03-ext-s2-length-1.mp3":
    "[warm] Symbols don't make a key weaker. They just add far less than length does.",
  "/audio/wren/m03-ext-s2-length-2.mp3":
    "[warm] Right. Seven clever characters fall fast. Twenty-two plain letters bury the rig for centuries.",
  "/audio/wren/m03-ext-s2-length-3.mp3":
    "[warm] Capitals or not makes little difference. It's the length that slows the rig down.",
  "/audio/wren/m03-ext-s2-length-4.mp3":
    "[warm] Not always. Real words in a famous line are on the list. These ones are random, and there are lots of them.",
  "/audio/wren/m03-ext-s2-swaps-no.mp3":
    "[warm] Not quite. Read each key the way the rig does, swaps and all.",
  "/audio/wren/m03-ext-s2-swaps-1.mp3":
    "[warm] Hyphens aren't magic. What matters is what the rig can guess, and how long the key is.",
  "/audio/wren/m03-ext-s2-swaps-2.mp3":
    "[warm] Years are some of the first things the rig tries. They make a key weaker, not stronger.",
  "/audio/wren/m03-ext-s2-swaps-3.mp3":
    "[warm] Capitals barely slow the rig. The real story is in the other key.",
  "/audio/wren/m03-ext-s2-swaps-4.mp3":
    "[warm] Right. Under the swaps, it's still the word password, which sits right at the top of the rig's list.",
  "/audio/wren/m03-ext-s2-profile-no.mp3":
    "[warm] Not quite. They're the same length, so check both against Priya's profile.",
  "/audio/wren/m03-ext-s2-profile-1.mp3":
    "[warm] Right. Her name, her cat and her team are all clues she has posted. The rig feeds them straight in.",
  "/audio/wren/m03-ext-s2-profile-2.mp3":
    "[warm] Typing time doesn't matter to the rig. Where the words came from does.",
  "/audio/wren/m03-ext-s2-profile-3.mp3":
    "[warm] Capitals barely matter either way. The words themselves are the giveaway.",
  "/audio/wren/m03-ext-s2-profile-4.mp3":
    "[warm] Mango is safe here because it's random, not because it's a fruit.",
  "/audio/wren/m03-ext-s2-famous-no.mp3":
    "[warm] Not quite. Longer isn't everything. One of the keys has a note under it. Read that before you choose.",
  "/audio/wren/m03-ext-s2-famous-1.mp3":
    "[warm] Repeating a word adds a little, not a lot. The bigger problem is the whole line.",
  "/audio/wren/m03-ext-s2-famous-2.mp3":
    "[warm] Length isn't the problem here. The problem is that everyone knows it.",
  "/audio/wren/m03-ext-s2-famous-3.mp3":
    "[warm] Right. A chorus everyone sings is on the list already. Random has to mean truly random.",
  "/audio/wren/m03-ext-s2-famous-4.mp3":
    "[warm] Badger works because it's random, not because it's an animal.",
  "/audio/wren/m03-ext-s2-solved.mp3":
    "[warm] Four duels, four winners. Length beat clever symbols, swaps didn't fool the rig, her own life gave her away, and a famous line was already on the list.",

  // Stage 3, lock every door (helping a friend): every piece of feedback, then the closing line
  "/audio/wren/m03-ext-s3-first-1.mp3":
    "[warm] Priya fixes the forum, but SKELETON KEY has already tried her old password on her email. He's in. The leak started there, but the copied password works everywhere else she used it. The forum is the least of her worries now. Try this step again.",
  "/audio/wren/m03-ext-s3-first-2.mp3":
    "[warm] Her games are safe for now, but from her email, SKELETON KEY resets her GameHub password anyway. From inside her email, he could reset GameHub too. Lock the master door first. Try this step again.",
  "/audio/wren/m03-ext-s3-first-3.mp3":
    "[warm] Priya opens her email settings first. Once that password is changed, nobody can use her email to reset her other accounts. Right. Email is the master door. Save it first, then work down the list.",
  "/audio/wren/m03-ext-s3-first-4.mp3":
    "[warm] The forum fixes its own site. Meanwhile her copied password still opens her email and GameHub. The forum can't change her other passwords. Only Priya can, and fast. Try this step again.",
  "/audio/wren/m03-ext-s3-make-1.mp3":
    "[warm] She picks four random words, pictures them as one silly scene so she won't forget them, and saves them as her new email password. Yes. Long, random and about nothing, so it's on no list.",
  "/audio/wren/m03-ext-s3-make-2.mp3":
    "[warm] The rig tries her cat's name and her birth year in its very first second. Her new key falls straight away. Her cat and her birth year are on her profile. The rig reads those first. Try this step again.",
  "/audio/wren/m03-ext-s3-make-3.mp3":
    "[warm] The rig tries every swap of her old password straight away. It falls in minutes. Swaps don't fool the rig. Her new key needs to be new, long and random. Try this step again.",
  "/audio/wren/m03-ext-s3-make-4.mp3":
    "[warm] However clever it looks, it's short. A rig chews through it in an afternoon. Short is the problem. Length beats clever. Try this step again.",
  "/audio/wren/m03-ext-s3-unique-1.mp3":
    "[warm] A year later, one of them leaks, and that one key opens her email again. Even a strong key, reused, is one leak away from opening every door. Try this step again.",
  "/audio/wren/m03-ext-s3-unique-2.mp3":
    "[warm] SKELETON KEY tries her old password on GameHub. It works. Her old password is on his list now. Change it everywhere she used it. Try this step again.",
  "/audio/wren/m03-ext-s3-unique-3.mp3":
    "[warm] The rig tries her email password with every number on the end. They all fall. A small change to the same key is still the same key to the rig. Try this step again.",
  "/audio/wren/m03-ext-s3-unique-4.mp3":
    "[warm] GameHub, the forum and the six weak ones each get their own new key. One leak can only ever open one door. Right. A different key for every door stops one leak spreading.",
  "/audio/wren/m03-ext-s3-remember-1.mp3":
    "[warm] Her little brother borrows her phone and finds the note in seconds. One peek and they're all gone. That's not a vault, it's a gift. Try this step again.",
  "/audio/wren/m03-ext-s3-remember-2.mp3":
    "[warm] The manager keeps every key safe behind one strong key that only Priya knows. Yes. A manager remembers them all, so she only has to remember one.",
  "/audio/wren/m03-ext-s3-remember-3.mp3":
    "[warm] A friend at a sleepover reads it out loud. Anyone walking past can read it. A manager locks them all away. Try this step again.",
  "/audio/wren/m03-ext-s3-remember-4.mp3":
    "[warm] It's easy to remember, and one leak opens every door again. That's the problem she just fixed. One key for each door. Try this step again.",
  "/audio/wren/m03-ext-s3-second-1.mp3":
    "[warm] Her password is strong, but if it ever leaks, it's the only lock on the door. A second lock means a leaked password still isn't enough to get in. Try this step again.",
  "/audio/wren/m03-ext-s3-second-2.mp3":
    "[warm] The rig adds a ! to every guess anyway. Nothing changes. An exclamation mark is decoration, not a second lock. Try this step again.",
  "/audio/wren/m03-ext-s3-second-3.mp3":
    "[warm] Now signing in needs a code sent to her phone too. A guessed password alone can't get in. Right. And nobody real will ever ask her for that code.",
  "/audio/wren/m03-ext-s3-second-4.mp3":
    "[warm] Now the same key sits on two doors, and one leak opens both. A second lock means a second code, not a second copy. Try this step again.",
  "/audio/wren/m03-ext-s3-solved.mp3":
    "[warm] Every door is locked. Email first, long random words, the six weak ones changed, a different key for each door, a manager to remember them and a second lock on top. SKELETON KEY's rig has nothing left to guess.",

  // The agent debrief: each question, then the reason for every option
  "/audio/wren/m03-ext-q1.mp3":
    "[warm] One of Priya's passwords was ten characters long, but it was just the top row of her keyboard. Why would the rig still guess it?",
  "/audio/wren/m03-ext-q1-1.mp3":
    "[warm] Ten characters can help. But a row of keys is a pattern the rig already knows. Have another go.",
  "/audio/wren/m03-ext-q1-2.mp3":
    "[warm] A capital wouldn't save it. The rig knows every keyboard row by heart. Have another go.",
  "/audio/wren/m03-ext-q1-3.mp3":
    "[warm] Not being a word usually helps. This one is a keyboard row the rig already has. Have another go.",
  "/audio/wren/m03-ext-q1-4.mp3":
    "[warm] Right. The rig works down a list, and keyboard rows sit near the top.",
  "/audio/wren/m03-ext-q2.mp3":
    "[warm] Priya's cat and her birth year made one of her weakest passwords. Why was it so easy for the rig?",
  "/audio/wren/m03-ext-q2-1.mp3":
    "[warm] Length matters, but the bigger problem is where the parts came from. Have another go.",
  "/audio/wren/m03-ext-q2-2.mp3":
    "[warm] Right. Her cat is in her photos and her birth year is in a birthday post. Nothing in it was secret.",
  "/audio/wren/m03-ext-q2-3.mp3":
    "[warm] Nothing is banned. A pet's name is just easy to find. Have another go.",
  "/audio/wren/m03-ext-q2-4.mp3":
    "[warm] An exclamation mark wouldn't save it. The rig adds one to its guesses anyway. Have another go.",
  "/audio/wren/m03-ext-q3.mp3":
    "[warm] In the first duel, why did the long plain key beat the short one full of symbols?",
  "/audio/wren/m03-ext-q3-1.mp3":
    "[warm] Right. Length is the real lever, not clever symbols.",
  "/audio/wren/m03-ext-q3-2.mp3":
    "[warm] Symbols don't weaken a key. They just add far less than length does. Have another go.",
  "/audio/wren/m03-ext-q3-3.mp3":
    "[warm] The rig guesses everything. The short key was just much quicker to reach. Have another go.",
  "/audio/wren/m03-ext-q3-4.mp3":
    "[warm] Not on their own. It was the length that buried the rig. Have another go.",
  "/audio/wren/m03-ext-q4.mp3":
    "[warm] Why didn't the line from the hit song make a good passphrase, even though it was long?",
  "/audio/wren/m03-ext-q4-1.mp3":
    "[warm] Typing speed doesn't matter to the rig. Everyone knowing the words does. Have another go.",
  "/audio/wren/m03-ext-q4-2.mp3":
    "[warm] Repeating isn't banned. The real problem is that the whole line is famous. Have another go.",
  "/audio/wren/m03-ext-q4-3.mp3":
    "[warm] Right. A chorus everyone sings is one of the first things it tries. Random has to mean truly random.",
  "/audio/wren/m03-ext-q4-4.mp3":
    "[warm] Hyphens are fine. The other key had them too, and it held. Have another go.",
  "/audio/wren/m03-ext-q5.mp3":
    "[warm] Why did Priya fix her email before GameHub and the forum?",
  "/audio/wren/m03-ext-q5-1.mp3":
    "[warm] Age doesn't matter. What her email can do does. Have another go.",
  "/audio/wren/m03-ext-q5-2.mp3":
    "[warm] Right. The forgot password button sends a reset link to her email. Own the email, and you own everything.",
  "/audio/wren/m03-ext-q5-3.mp3":
    "[warm] The forum fixing its site doesn't change her other passwords. Her email was the biggest risk. Have another go.",
  "/audio/wren/m03-ext-q5-4.mp3":
    "[warm] Waiting for a warning gives SKELETON KEY time. The master door comes first. Have another go.",
};
