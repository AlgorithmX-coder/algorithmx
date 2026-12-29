/**
 * WREN's spoken scripts for the Case 13 extension ("Side Door Sweep"),
 * separate from the on-screen text in app/explorers/extensions/case13.ts.
 * Same standard as mission01ext.mjs: one [tag] at the start by role, complete
 * sentences, and the SAME words as the screen. Every piece of answer feedback
 * and each debrief question is spoken too; those lines are built from the
 * content by app/explorers/extensions/voice.ts, and content.test.ts checks
 * every one here word for word, and that its clip is recorded.
 *
 * Record: node --env-file=.env.local scripts/generate-explorers-wren-mission.mjs 13ext --takes 1 --no-retake
 * (add --only <clip> or --skip <clip,clip> to leave signed-off clips alone)
 */
export const mission13extVoiceScripts = {
  "/audio/wren/m13-ext-briefing.mp3":
    "[warm] Welcome back, Agent. You closed Backdoors, but SKELETON KEY has picked a new target. Dylan's password is strong, so he's gone looking for side doors. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",
  "/audio/wren/m13-ext-s1.mp3":
    "[warm] The front door holds, Agent. So SKELETON KEY has clicked forgot password on Dylan's accounts. First, find every post that answers a reset question. Then check the answers Dylan has set.",
  "/audio/wren/m13-ext-s2.mp3":
    "[warm] Now harden the recovery path itself. Each slot has three choices. Pick the one that holds, then pick the reason why.",
  "/audio/wren/m13-ext-s3.mp3":
    "[warm] Last stage, Agent. One more kind of door: the session. Here's every device still signed in to Dylan's email. Sort each one. Keep it, sign it out, or report it.",
  "/audio/wren/m13-ext-debrief.mp3":
    "[proud] Side door slammed, Agent. You traced the crumbs, hardened the recovery path, and swept every forgotten session. SKELETON KEY can walk round the back, but there's nothing left to open. Extension done.",

  // Stage 1, the crumb chain (spot): every piece of feedback, then the closing line
  "/audio/wren/m13-ext-s1-pet.mp3":
    "[warm] First pet, answered. Pickle is right there in the post, for anyone to read.",
  "/audio/wren/m13-ext-s1-rain.mp3":
    "[warm] Annoying, but it answers none of the three questions.",
  "/audio/wren/m13-ext-s1-school.mp3":
    "[warm] First school, answered by a photo. The name on his jumper is all SKELETON KEY needs.",
  "/audio/wren/m13-ext-s1-quiz.mp3":
    "[warm] A plan for Friday answers no reset question. It's fine to leave.",
  "/audio/wren/m13-ext-s1-street.mp3":
    "[warm] The street he grew up on, in his own words. Anyone can read it off the post.",
  "/audio/wren/m13-ext-s1-swim.mp3":
    "[warm] Something to be proud of, and no help with any of the three questions.",
  "/audio/wren/m13-ext-s1-posts-done.mp3":
    "[warm] Three posts, three answers. Pet, school and street, all public. The questions assumed Dylan's life was a secret, but it's posted. Now, check his answers.",
  "/audio/wren/m13-ext-s1-gh.mp3":
    "[warm] The true answer, and it's in his posts. That door is wide open.",
  "/audio/wren/m13-ext-s1-pp1.mp3":
    "[warm] Made up, which is good. But it's the same nonsense as his first school answer. One leak and both fall together.",
  "/audio/wren/m13-ext-s1-mail.mp3":
    "[warm] Made up, used once, and saved in his vault. Nobody can find that in his posts.",
  "/audio/wren/m13-ext-s1-pp2.mp3":
    "[warm] Same nonsense as his first pet answer. Nonsense works, but each question needs its own.",
  "/audio/wren/m13-ext-s1-music.mp3":
    "[warm] True, and he posted it when he moved. SKELETON KEY just reads it off his post.",
  "/audio/wren/m13-ext-s1-photos.mp3":
    "[warm] Nonsense that's used nowhere else. The tortoise post can't help anyone here.",
  "/audio/wren/m13-ext-s1-solved.mp3":
    "[warm] Four side doors still open: two true answers from his posts, and one nonsense answer used twice. Different nonsense for every question, saved in the vault. Then the crumbs open nothing.",

  // Stage 2, harden the side door (verdict): every piece of feedback, then the closing line
  "/audio/wren/m13-ext-s2-yes.mp3":
    "[warm] Right. Now, why?",
  "/audio/wren/m13-ext-s2-email-no.mp3":
    "[warm] Not quite. Picture a reset message arriving there next year. Who would see it?",
  "/audio/wren/m13-ext-s2-email-1.mp3":
    "[warm] Right. Fresh, watched and double locked. Recovery flows through his strongest room.",
  "/audio/wren/m13-ext-s2-email-2.mp3":
    "[warm] Safe today, gone in July. Then the reset goes nowhere, or to whoever gets the address next.",
  "/audio/wren/m13-ext-s2-email-3.mp3":
    "[warm] Secret, but never checked. Nobody would notice a reset arriving there.",
  "/audio/wren/m13-ext-s2-email-4.mp3":
    "[warm] His name isn't enough. A stale address is a door someone else can claim.",
  "/audio/wren/m13-ext-s2-phone-no.mp3":
    "[warm] Not quite. Think about who could have that old number now, and what a backup is for.",
  "/audio/wren/m13-ext-s2-phone-1.mp3":
    "[warm] They don't stop working. They get given to someone new, and that person gets the codes.",
  "/audio/wren/m13-ext-s2-phone-2.mp3":
    "[warm] Neither is always safer. A current one beats a stale one, every time.",
  "/audio/wren/m13-ext-s2-phone-3.mp3":
    "[warm] Right. Current, and checked every year. Old numbers get handed to strangers.",
  "/audio/wren/m13-ext-s2-phone-4.mp3":
    "[warm] Nobody, including Dylan. One lost email would lock him out for good. Backups need backups.",
  "/audio/wren/m13-ext-s2-answers-no.mp3":
    "[warm] Not quite. Picture him needing one of these answers in a year. Or someone else reading it.",
  "/audio/wren/m13-ext-s2-answers-1.mp3":
    "[warm] He might, the day he forgets a password. That's what recovery is for.",
  "/audio/wren/m13-ext-s2-answers-2.mp3":
    "[warm] A notes file opens for anyone who gets into the phone.",
  "/audio/wren/m13-ext-s2-answers-3.mp3":
    "[warm] Not dozens of them. Nonsense is hard to remember. That's why the vault keeps it.",
  "/audio/wren/m13-ext-s2-answers-4.mp3":
    "[warm] Right. Unfindable and unforgettable. The vault remembers the lies for him.",
  "/audio/wren/m13-ext-s2-solved.mp3":
    "[warm] Side door hardened. An email that's current and double locked, a number that's checked every year, and every made-up answer sealed in the vault. The crumb file opens nothing now.",

  // Stage 3, the device sweep (sort): every piece of feedback, then the closing line
  "/audio/wren/m13-ext-s3-phone.mp3":
    "[warm] That's the phone he's holding. A device he uses every day stays signed in.",
  "/audio/wren/m13-ext-s3-phone-hint.mp3":
    "[warm] Check it against what Dylan told you. Does he use this every day?",
  "/audio/wren/m13-ext-s3-laptop.mp3":
    "[warm] The family laptop, used every day. That one is him.",
  "/audio/wren/m13-ext-s3-laptop-hint.mp3":
    "[warm] Check what Dylan told you about the things he uses every day.",
  "/audio/wren/m13-ext-s3-library.mp3":
    "[warm] It was him, a week ago. Walking away doesn't sign you out. To the account, whoever sits there next is Dylan.",
  "/audio/wren/m13-ext-s3-library-hint.mp3":
    "[warm] It was him once. But is that door still being used?",
  "/audio/wren/m13-ext-s3-oldphone.mp3":
    "[warm] His own phone, but a forgotten door. If it's lost or passed on, it opens his email. Sign it out.",
  "/audio/wren/m13-ext-s3-oldphone-hint.mp3":
    "[warm] It's his, but when did he last use it?",
  "/audio/wren/m13-ext-s3-grandad.mp3":
    "[warm] A borrowed tablet, still holding his door open. His grandad is no threat, but the session should still close.",
  "/audio/wren/m13-ext-s3-grandad-hint.mp3":
    "[warm] He knows this one well. But is he still using it?",
  "/audio/wren/m13-ext-s3-town.mp3":
    "[warm] A stranger's session. Report it, so the platform sees who it was. Then sign out everywhere once.",
  "/audio/wren/m13-ext-s3-town-hint.mp3":
    "[warm] Check what Dylan told you. Has he ever been to that town?",
  "/audio/wren/m13-ext-s3-night.mp3":
    "[warm] Not him: he was fast asleep. A stranger's phone is inside his email. Report it.",
  "/audio/wren/m13-ext-s3-night-hint.mp3":
    "[warm] Check what Dylan told you about three this morning.",
  "/audio/wren/m13-ext-s3-solved.mp3":
    "[warm] Swept. Two devices kept, three forgotten doors signed out, and two unknown sessions reported. Then one sign out everywhere, and he signs back in on his phone and laptop.",

  // The agent debrief: each question, then the reason for every option
  "/audio/wren/m13-ext-q1.mp3":
    "[warm] Why did the tortoise post open a side door into GameHub?",
  "/audio/wren/m13-ext-q1-1.mp3":
    "[warm] Likes aren't the issue. The post answers a reset question. Have another go.",
  "/audio/wren/m13-ext-q1-2.mp3":
    "[warm] Right. Questions about his life, answered by his feed. That's SKELETON KEY's back door.",
  "/audio/wren/m13-ext-q1-3.mp3":
    "[warm] It wasn't his password. It was the answer to first pet, and the reset opens the door. Have another go.",
  "/audio/wren/m13-ext-q1-4.mp3":
    "[warm] Posting is allowed. The trouble is that his true answer was on GameHub. Have another go.",

  "/audio/wren/m13-ext-q2.mp3":
    "[warm] Two answers were made-up nonsense. Why were they still a door left open?",
  "/audio/wren/m13-ext-q2-1.mp3":
    "[warm] Not this kind. Random words are hard to guess. The trouble was using them twice. Have another go.",
  "/audio/wren/m13-ext-q2-2.mp3":
    "[warm] Sites don't share answers. The risk is one leak opening both. Have another go.",
  "/audio/wren/m13-ext-q2-3.mp3":
    "[warm] Sites accept any answer. The robot never checks that it's true. Have another go.",
  "/audio/wren/m13-ext-q2-4.mp3":
    "[warm] Right. One leak and both questions fall together. Different nonsense for each.",

  "/audio/wren/m13-ext-q3.mp3":
    "[warm] The school email works today. Why is it still the wrong recovery email?",
  "/audio/wren/m13-ext-q3-1.mp3":
    "[warm] Right. A closed address can't get the reset, or someone else gets it. Recovery needs a door that stays fresh.",
  "/audio/wren/m13-ext-q3-2.mp3":
    "[warm] That isn't what makes it wrong. July is. Have another go.",
  "/audio/wren/m13-ext-q3-3.mp3":
    "[warm] They can. It's when the address closes that matters. Have another go.",
  "/audio/wren/m13-ext-q3-4.mp3":
    "[warm] He never types it. The site sends to it. Have another go.",

  "/audio/wren/m13-ext-q4.mp3":
    "[warm] The library session was Dylan's own. Why sign it out?",
  "/audio/wren/m13-ext-q4-1.mp3":
    "[warm] Some might, but nothing on the list says so. Until it's signed out, the door is open. Have another go.",
  "/audio/wren/m13-ext-q4-2.mp3":
    "[warm] Nobody asked. The session itself is the risk. Have another go.",
  "/audio/wren/m13-ext-q4-3.mp3":
    "[warm] Right. Walking away doesn't sign you out. Only signing out does.",
  "/audio/wren/m13-ext-q4-4.mp3":
    "[warm] Not his phone or laptop. Only the doors he isn't using. Have another go.",

  "/audio/wren/m13-ext-q5.mp3":
    "[warm] Why report the unknown phone, not just sign it out?",
  "/audio/wren/m13-ext-q5-1.mp3":
    "[warm] It can't reach the stranger's phone. It tells the platform what happened. Have another go.",
  "/audio/wren/m13-ext-q5-2.mp3":
    "[warm] Right. The report gives the platform the stranger's trail. Then sign out everywhere, once.",
  "/audio/wren/m13-ext-q5-3.mp3":
    "[warm] It does work. Reporting adds what signing out can't: a warning. Have another go.",
  "/audio/wren/m13-ext-q5-4.mp3":
    "[warm] Passwords aren't sent back. The report is about the stranger. Have another go.",
};
