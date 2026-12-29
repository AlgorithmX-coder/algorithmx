/**
 * WREN's spoken scripts for the Case 10 extension ("Sounds Like Gran"),
 * separate from the on-screen text in app/explorers/extensions/case10.ts.
 * Same standard as mission01ext.mjs: one [tag] at the start by role, complete
 * sentences, and the SAME words as the screen. Every piece of answer feedback
 * and each debrief question is spoken too; those lines are built from the
 * content by app/explorers/extensions/voice.ts, and content.test.ts checks
 * every one here word for word, and that its clip is recorded.
 *
 * Record: node --env-file=.env.local scripts/generate-explorers-wren-mission.mjs 10ext --takes 1 --no-retake
 * (add --only <clip> or --skip <clip,clip> to leave signed-off clips alone)
 */
export const mission10extVoiceScripts = {
  "/audio/wren/m10-ext-briefing.mp3":
    "[warm] Welcome back, Agent. You closed Vishing, but MIMIC is wearing voices again. This time it's Ben's gran, or something that sounds exactly like her. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",
  "/audio/wren/m10-ext-s1.mp3":
    "[warm] First, two calls ARC caught last week. The voices are perfect, so your ears won't help you. Tap every line that gives the clone away, and leave the lines that prove nothing.",
  "/audio/wren/m10-ext-s2.mp3":
    "[warm] Now Ben's family needs a code word. Each round, three ideas go head to head. Pick the one that would hold, then pick the reason why.",
  "/audio/wren/m10-ext-s3.mp3":
    "[warm] Last stage, Agent. A voice note has reached Ben, in a voice exactly like his gran's. He's forwarded it to you. Help him check it, one step at a time.",
  "/audio/wren/m10-ext-debrief.mp3":
    "[proud] Clone caught, Agent. You read the calls, picked code words that hold, and helped Ben trust the check over his ears. MIMIC can copy a voice, but never a secret. Extension done.",

  // Stage 1, read the calls (spot): every piece of feedback, then the closing line
  "/audio/wren/m10-ext-s1-itsdad.mp3":
    "[warm] It sounds exactly like him, but a voice proves nothing now. Seconds of audio make a perfect copy.",
  "/audio/wren/m10-ext-s1-mate.mp3":
    "[warm] A cover story, handed over before anyone asked. It explains away the strange number.",
  "/audio/wren/m10-ext-s1-match.mp3":
    "[warm] Knowing about the match proves nothing. A clone knows whatever the family posted.",
  "/audio/wren/m10-ext-s1-laugh.mp3":
    "[warm] The laugh is perfect too. Clones copy laughs and sighs. It proves nothing.",
  "/audio/wren/m10-ext-s1-rush.mp3":
    "[warm] The rush. Urgency comes first, always, because thinking is the clone's worst enemy.",
  "/audio/wren/m10-ext-s1-code.mp3":
    "[warm] The ask. A code is a key to an account, and the ask is the tell that never fades.",
  "/audio/wren/m10-ext-s1-trap.mp3":
    "[warm] The recognition trap. Ears used to be proof, and machines broke that.",
  "/audio/wren/m10-ext-s1-call-done.mp3":
    "[warm] Four giveaways: a cover story, the rush, the ask and the recognition trap. The voice, the match and the laugh proved nothing. Now for a video call.",
  "/audio/wren/m10-ext-s1-lag.mp3":
    "[warm] A fading tell. Next year's fakes will fix it. A clue today, but not proof.",
  "/audio/wren/m10-ext-s1-train.mp3":
    "[warm] The ask. Money, codes, secrets. No update will ever remove the ask.",
  "/audio/wren/m10-ext-s1-glasses.mp3":
    "[warm] A glitch, and glitches fade too. Every update scrubs a few more away.",
  "/audio/wren/m10-ext-s1-room.mp3":
    "[warm] His living room is in family photos online. It proves nothing either way.",
  "/audio/wren/m10-ext-s1-secret.mp3":
    "[warm] A secret ask. Keeping adults out is part of the ask, and that never fades.",
  "/audio/wren/m10-ext-s1-solved.mp3":
    "[warm] Six giveaways across two calls. In the call, a cover story, the rush, the ask and the recognition trap. In the video call, only the asks for money and secrecy will last. Spot with your eyes today, but trust the check forever.",

  // Stage 2, pick the code word (verdict): every piece of feedback, then the closing line
  "/audio/wren/m10-ext-s2-yes.mp3":
    "[warm] Right. Now, why?",
  "/audio/wren/m10-ext-s2-dinner-no.mp3":
    "[warm] Not quite. Has that one ever been online, anywhere at all?",
  "/audio/wren/m10-ext-s2-dinner-1.mp3":
    "[warm] They are, and that helps. But the real test is where a word has been.",
  "/audio/wren/m10-ext-s2-dinner-2.mp3":
    "[warm] Length isn't the problem. The dog is in loads of posts, so a clone can find it.",
  "/audio/wren/m10-ext-s2-dinner-3.mp3":
    "[warm] Right. A clone is built from what's online. This word never was.",
  "/audio/wren/m10-ext-s2-dinner-4.mp3":
    "[warm] This one is on the family page every year. Anyone can read it.",
  "/audio/wren/m10-ext-s2-car-no.mp3":
    "[warm] Not quite. A clone learns from recordings as well as posts. Where has each one been?",
  "/audio/wren/m10-ext-s2-car-1.mp3":
    "[warm] Right. The birthday video put rainbow toaster online, and the car was in a post. Only the wobbly moon stayed offline.",
  "/audio/wren/m10-ext-s2-car-2.mp3":
    "[warm] Not when they're in a post. A post is all a clone needs.",
  "/audio/wren/m10-ext-s2-car-3.mp3":
    "[warm] Rainbow toaster is silly too, but it was said in a video. Silly isn't enough.",
  "/audio/wren/m10-ext-s2-car-4.mp3":
    "[warm] Videos count. A clone learns from any recording, and that one is online.",
  "/audio/wren/m10-ext-s2-kitchen-no.mp3":
    "[warm] Not quite. The rule is never typed and never posted. Check each one against both.",
  "/audio/wren/m10-ext-s2-kitchen-1.mp3":
    "[warm] Not when the team is in a profile. A clone reads profiles.",
  "/audio/wren/m10-ext-s2-kitchen-2.mp3":
    "[warm] Typed means stored. If the chat is ever seen or leaked, the word goes with it.",
  "/audio/wren/m10-ext-s2-kitchen-3.mp3":
    "[warm] Length doesn't matter. Where the word has been does.",
  "/audio/wren/m10-ext-s2-kitchen-4.mp3":
    "[warm] Right. Typed or posted, a word can leak. Said out loud at home, it can't.",
  "/audio/wren/m10-ext-s2-solved.mp3":
    "[warm] Three rounds, three words that hold. Each one was made up and only ever said out loud. Every other idea had been online somewhere, or typed. A code word lives in your heads, and nowhere else.",

  // Stage 3, the voice note (response): every piece of feedback, then the closing line
  "/audio/wren/m10-ext-s3-first-1.mp3":
    "[warm] The code opens Ben's account, and whoever has it is in. Ears can't verify a voice any more. And a code is a key. Try this step again.",
  "/audio/wren/m10-ext-s3-first-2.mp3":
    "[warm] He replies: what's our word, Gran? Then he waits. Right. Urgency is the clone's tool. The code word is your check.",
  "/audio/wren/m10-ext-s3-first-3.mp3":
    "[warm] The answer comes back right. It was all on the family page. Knowing things proves nothing. A clone learns from what's online. Try this step again.",
  "/audio/wren/m10-ext-s3-first-4.mp3":
    "[warm] It sounds perfect, every time. Those tells have faded. Spotting fails in the end. Checking never does. Try this step again.",
  "/audio/wren/m10-ext-s3-nickname-1.mp3":
    "[warm] Plenty of people could. Gran says it in one of her birthday videos. A nickname is just a fact, and facts get posted. Try this step again.",
  "/audio/wren/m10-ext-s3-nickname-2.mp3":
    "[warm] A clone is no one in the family. It just studied them. Knowing the family isn't being the family. Try this step again.",
  "/audio/wren/m10-ext-s3-nickname-3.mp3":
    "[warm] He remembers last year's birthday video. Gran calls him Benny in it, twice. Right. A clone knows whatever was posted. Watch what it asks for, not what it knows.",
  "/audio/wren/m10-ext-s3-nickname-4.mp3":
    "[warm] A nickname says nothing about a phone. That part was a cover story. Cover stories explain away the strange number. They prove nothing. Try this step again.",
  "/audio/wren/m10-ext-s3-dodge-1.mp3":
    "[warm] Real Gran would say the word, or laugh and ask why he's being odd. Only a clone needs you to skip the check. Try this step again.",
  "/audio/wren/m10-ext-s3-dodge-2.mp3":
    "[warm] A bad line isn't a tell, and this was a text anyway. A crackle or a typo proves nothing. The dodge does. Try this step again.",
  "/audio/wren/m10-ext-s3-dodge-3.mp3":
    "[warm] Hurrying is exactly what the clone wants. Pressure to skip a check is part of the con. Try this step again.",
  "/audio/wren/m10-ext-s3-dodge-4.mp3":
    "[warm] He stops. Real Gran would just answer. Right. The dodge is the proof. It's the one check a clone can never pass.",
  "/audio/wren/m10-ext-s3-callback-1.mp3":
    "[warm] She picks up at home. Her phone is fine, and she never sent a voice note. Right. Call back on the number you already have, never the one that reached you.",
  "/audio/wren/m10-ext-s3-callback-2.mp3":
    "[warm] Another dodge, another push. The chat can't check itself. Asking the clone again only gives it another go. Try this step again.",
  "/audio/wren/m10-ext-s3-callback-3.mp3":
    "[warm] Too late by then. The code has already opened his account. Never send a code. Check first, by calling back. Try this step again.",
  "/audio/wren/m10-ext-s3-callback-4.mp3":
    "[warm] The voice answers again, still sounding just like Gran. That number belongs to the caller. Use the one saved in your contacts. Try this step again.",
  "/audio/wren/m10-ext-s3-tell-1.mp3":
    "[warm] The evidence is gone, and nobody else in the family is warned. Keep it, and tell an adult. Try this step again.",
  "/audio/wren/m10-ext-s3-tell-2.mp3":
    "[warm] Now the clip is online again, ready for the next clone to learn from. Posting feeds the clone. Tell an adult instead. Try this step again.",
  "/audio/wren/m10-ext-s3-tell-3.mp3":
    "[warm] His dad hears the whole thing. They report the number in the app, and the word stays in their heads. Right. An adult, a report, and a code word that never goes online.",
  "/audio/wren/m10-ext-s3-tell-4.mp3":
    "[warm] A texted word is a typed word. It isn't safe any more. Never typed, never posted. Say the new word out loud. Try this step again.",
  "/audio/wren/m10-ext-s3-solved.mp3":
    "[warm] Checked, not fooled. Ben slowed down, asked for the word, and saw that the nickname proved nothing. The dodge was the proof. He called Gran back on her own number and told his dad. Gran was fine all along.",

  // The agent debrief: each question, then the reason for every option
  "/audio/wren/m10-ext-q1.mp3":
    "[warm] The call sounded exactly like the girl's dad. Why couldn't that prove it was him?",
  "/audio/wren/m10-ext-q1-1.mp3":
    "[warm] Some do, but that isn't it. The voice was perfect, and it still wasn't him. Have another go.",
  "/audio/wren/m10-ext-q1-2.mp3":
    "[warm] Right. One birthday video is enough to clone a voice. Ears can't verify people any more.",
  "/audio/wren/m10-ext-q1-3.mp3":
    "[warm] The line was clear. A perfect voice still proves nothing. Have another go.",
  "/audio/wren/m10-ext-q1-4.mp3":
    "[warm] Faces can be copied too. Neither one proves who's there. Have another go.",

  "/audio/wren/m10-ext-q2.mp3":
    "[warm] Why were the mouth lag and the shimmer not enough to rely on?",
  "/audio/wren/m10-ext-q2-1.mp3":
    "[warm] They show up on any screen. The problem is that they're fading. Have another go.",
  "/audio/wren/m10-ext-q2-2.mp3":
    "[warm] You can see them today. Next year, you may not. Have another go.",
  "/audio/wren/m10-ext-q2-3.mp3":
    "[warm] They point the other way, but only for now. Have another go.",
  "/audio/wren/m10-ext-q2-4.mp3":
    "[warm] Right. Today's glitch is next month's fix. The ask is the tell that stays.",

  "/audio/wren/m10-ext-q3.mp3":
    "[warm] Why did a phrase said in a birthday video fail as a code word?",
  "/audio/wren/m10-ext-q3-1.mp3":
    "[warm] Right. Any word that went online is training data. A code word is never posted, typed or recorded.",
  "/audio/wren/m10-ext-q3-2.mp3":
    "[warm] Easy to remember is good. Being online is the problem. Have another go.",
  "/audio/wren/m10-ext-q3-3.mp3":
    "[warm] The video is online. Anyone can watch it, and so can a clone. Have another go.",
  "/audio/wren/m10-ext-q3-4.mp3":
    "[warm] Length doesn't matter. Where it's been does. Have another go.",

  "/audio/wren/m10-ext-q4.mp3":
    "[warm] The voice note dodged the code word. Why did that settle it?",
  "/audio/wren/m10-ext-q4-1.mp3":
    "[warm] They might. But real family answer the word, or laugh at you. Have another go.",
  "/audio/wren/m10-ext-q4-2.mp3":
    "[warm] The reply came by text, so the signal was fine. The dodge was a choice. Have another go.",
  "/audio/wren/m10-ext-q4-3.mp3":
    "[warm] Right. Real Gran just answers. The dodge is the one thing a clone can't avoid.",
  "/audio/wren/m10-ext-q4-4.mp3":
    "[warm] Anyone can forget. But real Gran wouldn't push to skip it. Have another go.",

  "/audio/wren/m10-ext-q5.mp3":
    "[warm] Why did Ben call Gran on the number in his contacts, not the one that sent the voice note?",
  "/audio/wren/m10-ext-q5-1.mp3":
    "[warm] Signal has nothing to do with it. Who answers does. Have another go.",
  "/audio/wren/m10-ext-q5-2.mp3":
    "[warm] Right. Call it, and the clone answers. The saved number reaches the real Gran.",
  "/audio/wren/m10-ext-q5-3.mp3":
    "[warm] Maybe, but that's not why. The other number is the clone's. Have another go.",
  "/audio/wren/m10-ext-q5-4.mp3":
    "[warm] It would ring, and the clone would answer in her voice. Have another go.",
};
