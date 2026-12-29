/**
 * WREN's spoken scripts for the Case 12 extension ("Unsealed"),
 * separate from the on-screen text in app/explorers/extensions/case12.ts.
 * Same standard as mission01ext.mjs: one [tag] at the start by role, complete
 * sentences, and the SAME words as the screen. Every piece of answer feedback
 * and each debrief question is spoken too; those lines are built from the
 * content by app/explorers/extensions/voice.ts, and content.test.ts checks
 * every one here word for word, and that its clip is recorded.
 *
 * Record: node --env-file=.env.local scripts/generate-explorers-wren-mission.mjs 12ext --takes 1 --no-retake
 * (add --only <clip> or --skip <clip,clip> to leave signed-off clips alone)
 */
export const mission12extVoiceScripts = {
  "/audio/wren/m12-ext-briefing.mp3":
    "[warm] Welcome back, Agent. You closed Man in the Middle, but PACKRAT has found a new nest: the free Wi-Fi in a train station café. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",
  "/audio/wren/m12-ext-s1.mp3":
    "[warm] A new nest, Agent. PACKRAT is sitting in a train station café, on its free Wi-Fi. Grace is there too, waiting for the train home from a school trip. Sort everything she sends by how it travels: a postcard, a sealed envelope, or end-to-end.",
  "/audio/wren/m12-ext-s2.mp3":
    "[warm] Now the café calls. Each card is something Grace wants to do at the station. Pick the safe move, then pick the reason why.",
  "/audio/wren/m12-ext-s3.mp3":
    "[warm] Last stage, Agent. Hugo is on the trip too, and he's just messaged you. He signed in somewhere this morning, on the station Wi-Fi. Help him, one step at a time.",
  "/audio/wren/m12-ext-debrief.mp3":
    "[proud] Every journey sealed, Agent. You told postcards from envelopes, made the café calls, and helped Hugo fix what had already gone. PACKRAT's nest is full of gibberish. Extension done.",

  // Stage 1, postcard or envelope (sort): every piece of feedback, then the closing line
  "/audio/wren/m12-ext-s1-quiz.mp3":
    "[warm] No padlock, so it travels as a postcard. Every machine on the way can read her answers, and PACKRAT keeps them.",
  "/audio/wren/m12-ext-s1-quiz-hint.mp3":
    "[warm] Look for a seal first. Is there a padlock, or end-to-end, anywhere on this one?",
  "/audio/wren/m12-ext-s1-portal.mp3":
    "[warm] The padlock seals the journey. On the way, it's gibberish to PACKRAT. The school reads it once it arrives.",
  "/audio/wren/m12-ext-s1-portal-hint.mp3":
    "[warm] Something seals this one. Now think about who reads it when it arrives.",
  "/audio/wren/m12-ext-s1-cousin.mp3":
    "[warm] End-to-end, phone to phone. Only Grace and her cousin can read it. Not PACKRAT, and not even the app company.",
  "/audio/wren/m12-ext-s1-cousin-hint.mp3":
    "[warm] Read what the chat app promises. Who is able to read it at the far end?",
  "/audio/wren/m12-ext-s1-blog.mp3":
    "[warm] No padlock, so her name and school cross the room as a postcard. PACKRAT collects crumbs like these.",
  "/audio/wren/m12-ext-s1-blog-hint.mp3":
    "[warm] Check the label. Is anything sealing this journey at all?",
  "/audio/wren/m12-ext-s1-call.mp3":
    "[warm] End-to-end again. Only the two phones on the call can see it. To PACKRAT, it's noise.",
  "/audio/wren/m12-ext-s1-call-hint.mp3":
    "[warm] Read what the app promises. Who is able to see the call?",
  "/audio/wren/m12-ext-s1-club.mp3":
    "[warm] A slide has only twenty-five settings. PACKRAT tries them all in a minute, and the page has no padlock anyway. Still a postcard.",
  "/audio/wren/m12-ext-s1-club-hint.mp3":
    "[warm] Scrambled isn't the same as sealed. How long would it take to try every slide?",
  "/audio/wren/m12-ext-s1-library.mp3":
    "[warm] The padlock seals even a dull search. It crosses the nest as gibberish, and only the library reads it.",
  "/audio/wren/m12-ext-s1-library-hint.mp3":
    "[warm] There is a seal here. Who gets to read it once it arrives?",
  "/audio/wren/m12-ext-s1-solved.mp3":
    "[warm] Seven journeys sorted. Three postcards he could read, two sealed envelopes, and two end-to-end. A scrambled note is still a postcard. Only a real seal keeps PACKRAT out.",

  // Stage 2, café calls (verdict): every piece of feedback, then the closing line
  "/audio/wren/m12-ext-s2-yes.mp3":
    "[warm] Right. Now, why?",
  "/audio/wren/m12-ext-s2-mum-no.mp3":
    "[warm] Not quite. Check what's protecting the message itself, not just the network.",
  "/audio/wren/m12-ext-s2-mum-1.mp3":
    "[warm] Not always. Whoever named the network runs it. It could be a laptop in the corner.",
  "/audio/wren/m12-ext-s2-mum-2.mp3":
    "[warm] Size doesn't matter. A short postcard is read just as easily as a long one.",
  "/audio/wren/m12-ext-s2-mum-3.mp3":
    "[warm] Right. Sealing exists for roads you don't control. To PACKRAT, her message is only noise.",
  "/audio/wren/m12-ext-s2-mum-4.mp3":
    "[warm] The staff didn't wire it, and they can't see who's snooping. Padlocks vouch for journeys. People can't.",
  "/audio/wren/m12-ext-s2-forum-no.mp3":
    "[warm] Not quite. This page has no seal at all. Is there anything else she can change?",
  "/audio/wren/m12-ext-s2-forum-1.mp3":
    "[warm] Right. The page still has no padlock, so the road has to be hers. Known road or sealed envelope, always one.",
  "/audio/wren/m12-ext-s2-forum-2.mp3":
    "[warm] A minute is plenty. A postcard is read the moment it passes the nest.",
  "/audio/wren/m12-ext-s2-forum-3.mp3":
    "[warm] It doesn't. The page is still unsealed. What changes is the road it travels.",
  "/audio/wren/m12-ext-s2-forum-4.mp3":
    "[warm] Signal is about distance. It says nothing about who runs the network.",
  "/audio/wren/m12-ext-s2-networks-no.mp3":
    "[warm] Not quite. Think about what a network's name can prove, and what this page already has.",
  "/audio/wren/m12-ext-s2-networks-1.mp3":
    "[warm] Anyone can type official into a network name. A laptop on the next table could.",
  "/audio/wren/m12-ext-s2-networks-2.mp3":
    "[warm] He keeps everything, dull or not. Something else protects this page.",
  "/audio/wren/m12-ext-s2-networks-3.mp3":
    "[warm] Two names prove nothing about either one.",
  "/audio/wren/m12-ext-s2-networks-4.mp3":
    "[warm] Right. A network's name proves nothing. The padlock seals the journey, whoever runs the road.",
  "/audio/wren/m12-ext-s2-club-no.mp3":
    "[warm] Not quite. Scrambled isn't the same as sealed. Which choice really seals it?",
  "/audio/wren/m12-ext-s2-club-1.mp3":
    "[warm] Seconds, not days. Whatever the slide, there are only twenty-five to try.",
  "/audio/wren/m12-ext-s2-club-2.mp3":
    "[warm] Right. Anyone can try every slide in a minute. The chat's end-to-end seal can't be broken that way.",
  "/audio/wren/m12-ext-s2-club-3.mp3":
    "[warm] Nobody needs to guess it. Trying all twenty-five finds it in a minute.",
  "/audio/wren/m12-ext-s2-club-4.mp3":
    "[warm] End-to-end doesn't slide letters at all. Modern seals use maths, with far too many keys to ever try.",
  "/audio/wren/m12-ext-s2-solved.mp3":
    "[warm] Four calls, all safe. A sealed chat on a strange road, phone data for an open page, a padlock on either network, and no slide ciphers. Known road or sealed envelope, always one.",

  // Stage 3, already sent (response): every piece of feedback, then the closing line
  "/audio/wren/m12-ext-s3-read-1.mp3":
    "[warm] He relaxes, and the password stays exactly as it was. PACKRAT doesn't care what the forum is about. He keeps every postcard he can read. Try this step again.",
  "/audio/wren/m12-ext-s3-read-2.mp3":
    "[warm] He decides that password belongs to PACKRAT now, and plans to change it. Right. A postcard on an unknown road may well have been read. Assume it was.",
  "/audio/wren/m12-ext-s3-read-3.mp3":
    "[warm] From now on, yes. But this morning's postcard has already passed the nest. Sealing protects from now on. It can't unsend what already went. Try this step again.",
  "/audio/wren/m12-ext-s3-read-4.mp3":
    "[warm] The account goes, but the same password still opens GameHub. The password is the problem, and it's on another door too. Try this step again.",
  "/audio/wren/m12-ext-s3-where-1.mp3":
    "[warm] The new password crosses the same nest, on the same unsealed page. Unknown road and no padlock, again. Never both. Try this step again.",
  "/audio/wren/m12-ext-s3-where-2.mp3":
    "[warm] A private window only hides his history on the phone. The journey is still a postcard. Private windows don't seal anything. Only the padlock does. Try this step again.",
  "/audio/wren/m12-ext-s3-where-3.mp3":
    "[warm] He switches to phone data before he types a single letter. Right. The page still has no padlock, so the road has to be one he knows.",
  "/audio/wren/m12-ext-s3-where-4.mp3":
    "[warm] A month later, the old password still works for whoever kept it. Waiting only keeps the door open for longer. Try this step again.",
  "/audio/wren/m12-ext-s3-gamehub-1.mp3":
    "[warm] His GameHub account gets its own new password from his password manager, and two-step sign-in. Right. One read password should open nothing else. Different passwords, and a second lock.",
  "/audio/wren/m12-ext-s3-gamehub-2.mp3":
    "[warm] Now one password guards both doors again. One key on two doors means one leak opens both. Try this step again.",
  "/audio/wren/m12-ext-s3-gamehub-3.mp3":
    "[warm] The password he saw fits GameHub too. Reused passwords travel. One read on the forum is one read everywhere it's used. Try this step again.",
  "/audio/wren/m12-ext-s3-gamehub-4.mp3":
    "[warm] The rig tries the old password with every number on the end. A new number on an old password fools nobody. Try this step again.",
  "/audio/wren/m12-ext-s3-warn-1.mp3":
    "[warm] People ignore it. Sealed pages on free Wi-Fi are fine, and they know it. Too big a rule gets broken. The real one is small enough to keep. Try this step again.",
  "/audio/wren/m12-ext-s3-warn-2.mp3":
    "[warm] The staff can't see the snooping. They didn't wire the network. Padlocks vouch for journeys. People can't. Try this step again.",
  "/audio/wren/m12-ext-s3-warn-3.mp3":
    "[warm] Nobody does, and Grace can't tell her mum which train she's on. Hiding isn't the fix. Sealing the journey is. Try this step again.",
  "/audio/wren/m12-ext-s3-warn-4.mp3":
    "[warm] Everyone gets one small rule they can keep: look for the padlock, or switch the road. Right. Unknown road and no padlock, never both at once.",
  "/audio/wren/m12-ext-s3-solved.mp3":
    "[warm] Fixed, and the group is warned. Hugo couldn't unsend the postcard, but he made it worthless: new passwords, changed on a road he knows, and a second lock.",

  // The agent debrief: each question, then the reason for every option
  "/audio/wren/m12-ext-q1.mp3":
    "[warm] The club's note was scrambled with a slide of seventeen. Why was it still not safe?",
  "/audio/wren/m12-ext-q1-1.mp3":
    "[warm] No slide is big enough. Seventeen or three, there are still only twenty-five to try. Have another go.",
  "/audio/wren/m12-ext-q1-2.mp3":
    "[warm] Rules aren't the problem. The scrambling is just too easy to undo. Have another go.",
  "/audio/wren/m12-ext-q1-3.mp3":
    "[warm] Right. A secret with twenty-five possibilities isn't a secret for long.",
  "/audio/wren/m12-ext-q1-4.mp3":
    "[warm] It wasn't, and nobody needed it. Trying every slide finds it in a minute. Have another go.",

  "/audio/wren/m12-ext-q2.mp3":
    "[warm] What did the padlock on the school portal promise Grace?",
  "/audio/wren/m12-ext-q2-1.mp3":
    "[warm] Right. The journey is sealed. That's the padlock's promise, and its only one.",
  "/audio/wren/m12-ext-q2-2.mp3":
    "[warm] The padlock seals the road, not the place it leads to. Honest is a different check. Have another go.",
  "/audio/wren/m12-ext-q2-3.mp3":
    "[warm] The school reads it once it arrives. That's who she sent it to. Have another go.",
  "/audio/wren/m12-ext-q2-4.mp3":
    "[warm] Padlocks don't change speed. They change who can read the journey. Have another go.",

  "/audio/wren/m12-ext-q3.mp3":
    "[warm] Why couldn't even the chat app company read Grace's message to her cousin?",
  "/audio/wren/m12-ext-q3-1.mp3":
    "[warm] A promise is not a seal. End-to-end means the company couldn't look, even if it wanted to. Have another go.",
  "/audio/wren/m12-ext-q3-2.mp3":
    "[warm] Free Wi-Fi seals nothing. The chat app did the sealing. Have another go.",
  "/audio/wren/m12-ext-q3-3.mp3":
    "[warm] Deleting comes after. The message was sealed the whole way there. Have another go.",
  "/audio/wren/m12-ext-q3-4.mp3":
    "[warm] Right. Phone to phone. Nobody in the middle can read it, not even the app.",

  "/audio/wren/m12-ext-q4.mp3":
    "[warm] The old forum had no padlock. Why was phone data enough for Grace to sign in?",
  "/audio/wren/m12-ext-q4-1.mp3":
    "[warm] It doesn't. The page stays unsealed. The road is what changed. Have another go.",
  "/audio/wren/m12-ext-q4-2.mp3":
    "[warm] Right. Known road or sealed envelope: you always need at least one.",
  "/audio/wren/m12-ext-q4-3.mp3":
    "[warm] Speed doesn't stop reading. Who runs the road does. Have another go.",
  "/audio/wren/m12-ext-q4-4.mp3":
    "[warm] Every password matters, on every road. Have another go.",

  "/audio/wren/m12-ext-q5.mp3":
    "[warm] After switching to phone data, why did Hugo still change his password?",
  "/audio/wren/m12-ext-q5-1.mp3":
    "[warm] It doesn't. Passwords only change when you change them. Have another go.",
  "/audio/wren/m12-ext-q5-2.mp3":
    "[warm] Nothing like that happened. The postcard is the reason. Have another go.",
  "/audio/wren/m12-ext-q5-3.mp3":
    "[warm] Right. Sealing protects from now on. It can't unsend the past, so he made the old password worthless.",
  "/audio/wren/m12-ext-q5-4.mp3":
    "[warm] Not every day. He changed it because this one had been read. Have another go.",
};
