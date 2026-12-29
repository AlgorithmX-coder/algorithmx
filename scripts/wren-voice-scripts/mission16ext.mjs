/**
 * WREN's spoken scripts for the Case 16 extension ("Off the Market"),
 * separate from the on-screen text in app/explorers/extensions/case16.ts.
 * Same standard as mission01ext.mjs: one [tag] at the start by role, complete
 * sentences, and the SAME words as the screen. Every piece of answer feedback
 * and each debrief question is spoken too; those lines are built from the
 * content by app/explorers/extensions/voice.ts, and content.test.ts checks
 * every one here word for word, and that its clip is recorded.
 *
 * Record: node --env-file=.env.local scripts/generate-explorers-wren-mission.mjs 16ext --takes 1 --no-retake
 * (add --only <clip> or --skip <clip,clip> to leave signed-off clips alone)
 */
export const mission16extVoiceScripts = {
  "/audio/wren/m16-ext-briefing.mp3":
    "[warm] Welcome back, Agent. You closed Data Brokers, but PACKRAT is shopping again, and Jamie's trail is on his list. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",
  "/audio/wren/m16-ext-s1.mp3":
    "[warm] First, the small print. Jamie has a new phone, and three apps want something from him. Make the smart call on each one, then pick the reason why.",
  "/audio/wren/m16-ext-s2.mp3":
    "[warm] Now the check analysts run on themselves. Jamie asked you to look at his trail the way a collector would. Tap every clue a collector would use to link it all up.",
  "/audio/wren/m16-ext-s3.mp3":
    "[warm] Last stage, Agent. Here are nine moves Jamie could make. Sort each one. Does it cut a link, leave a good track, or do nothing to the file?",
  "/audio/wren/m16-ext-debrief.mp3":
    "[proud] File shrunk, Agent. You read the small print, ran the collector's check, and cut every link that made the file worth anything. PACKRAT can bid all he likes. What's left could be anyone. Extension done.",

  // Stage 1, read the small print (verdict): every piece of feedback, then the closing line
  "/audio/wren/m16-ext-s1-yes.mp3":
    "[warm] Right. Now, why?",
  "/audio/wren/m16-ext-s1-track-no.mp3":
    "[warm] Not quite. Remember the case. He doesn't have to hide, and he doesn't have to hand his habits over either.",
  "/audio/wren/m16-ext-s1-track-1.mp3":
    "[warm] Right. Saying no costs him nothing. The game still runs, and one more page goes missing from his file.",
  "/audio/wren/m16-ext-s1-track-2.mp3":
    "[warm] Tracking watches what he does in other apps. That's for selling, not for speed.",
  "/audio/wren/m16-ext-s1-track-3.mp3":
    "[warm] Not every one. He can play free games. He just doesn't have to hand over his habits.",
  "/audio/wren/m16-ext-s1-track-4.mp3":
    "[warm] It wouldn't. His levels stay. Only the watching stops.",
  "/audio/wren/m16-ext-s1-partners-no.mp3":
    "[warm] Not quite. A box someone else ticked is still his choice. Read what it shares, and who gets it.",
  "/audio/wren/m16-ext-s1-partners-1.mp3":
    "[warm] Nothing makes him leave it ticked. A box ticked for him is the app hoping he won't read it.",
  "/audio/wren/m16-ext-s1-partners-2.mp3":
    "[warm] The offers are the bait. What really gets shared is everything he does in the app.",
  "/audio/wren/m16-ext-s1-partners-3.mp3":
    "[warm] The app works either way. Only the sharing stops.",
  "/audio/wren/m16-ext-s1-partners-4.mp3":
    "[warm] Right. Partners are collectors by another name. Unticking the box keeps his activity off the market.",
  "/audio/wren/m16-ext-s1-switch-no.mp3":
    "[warm] Not quite. Two years is a lot. But think about his file from today onwards.",
  "/audio/wren/m16-ext-s1-switch-1.mp3":
    "[warm] It can't. Switching it off stops new pages, not old ones. That's still worth doing.",
  "/audio/wren/m16-ext-s1-switch-2.mp3":
    "[warm] Right. What's gone is gone. But from the day it's off, the file stops growing, and he keeps his game.",
  "/audio/wren/m16-ext-s1-switch-3.mp3":
    "[warm] A new game can ask the same thing. Checking the settings beats starting over.",
  "/audio/wren/m16-ext-s1-switch-4.mp3":
    "[warm] It doesn't. The game carries on. Only the sharing stops.",
  "/audio/wren/m16-ext-s1-solved.mp3":
    "[warm] Three prompts, three smart calls. No to tracking, the ready-ticked box unticked, and the sharing switch off. And he didn't give up a single app. That's trading on his own terms.",

  // Stage 2, audit the trail (spot): every piece of feedback, then the closing line
  "/audio/wren/m16-ext-s2-names.mp3":
    "[warm] That part's done right. Different names cut the biggest thread of all.",
  "/audio/wren/m16-ext-s2-photo.mp3":
    "[warm] Different names, same face. A photo links accounts just as well as a name does.",
  "/audio/wren/m16-ext-s2-score.mp3":
    "[warm] A score is trivia. Nobody bids on a racing record.",
  "/audio/wren/m16-ext-s2-bio.mp3":
    "[warm] Word for word the same. A collector matches that line in seconds.",
  "/audio/wren/m16-ext-s2-forum.mp3":
    "[warm] A question about a game gives a buyer nothing to use.",
  "/audio/wren/m16-ext-s2-birthday.mp3":
    "[warm] His birthday, with the date. Collectors use it to match files, and reset questions ask for it.",
  "/audio/wren/m16-ext-s2-profiles-done.mp3":
    "[warm] Three links: the same photo, the same bio, and a birthday with the date. Different names weren't enough. Now his oldest account.",
  "/audio/wren/m16-ext-s2-public.mp3":
    "[warm] A dead door nobody watches, except collectors. Public means collectable.",
  "/audio/wren/m16-ext-s2-cartoon.mp3":
    "[warm] Old opinions about a cartoon. A buyer can't do anything with those.",
  "/audio/wren/m16-ext-s2-trophy.mp3":
    "[warm] The same trophy as his new apps. That one photo ties the dead door to the live ones.",
  "/audio/wren/m16-ext-s2-rocket.mp3":
    "[warm] A drawing on its own links nothing. That's just a nine-year-old being proud.",
  "/audio/wren/m16-ext-s2-tags.mp3":
    "[warm] Years of map pins. Linked to the rest, they say where he grew up.",
  "/audio/wren/m16-ext-s2-solved.mp3":
    "[warm] Three more: the account is public, the same trophy links it to the new ones, and every post carries a map pin. That's his file, mapped. Now we shrink it.",

  // Stage 3, cut the links (sort): every piece of feedback, then the closing line
  "/audio/wren/m16-ext-s3-photos.mp3":
    "[warm] That's the photo thread cut. The three apps stop pointing at one face.",
  "/audio/wren/m16-ext-s3-photos-hint.mp3":
    "[warm] Look at the audit again. What was the same on every app?",
  "/audio/wren/m16-ext-s3-bios.mp3":
    "[warm] No more matching line. A collector can't stitch the apps together by the bio.",
  "/audio/wren/m16-ext-s3-bios-hint.mp3":
    "[warm] Check what the audit found on all three apps, word for word.",
  "/audio/wren/m16-ext-s3-close.mp3":
    "[warm] Every closed account is a page torn out of his file. The dead door, shut.",
  "/audio/wren/m16-ext-s3-close-hint.mp3":
    "[warm] Think about what the old account was still doing, years later.",
  "/audio/wren/m16-ext-s3-date.mp3":
    "[warm] The date goes. Collectors lose a match, and reset questions lose an answer.",
  "/audio/wren/m16-ext-s3-date-hint.mp3":
    "[warm] Look at what the birthday post gave away.",
  "/audio/wren/m16-ext-s3-forget.mp3":
    "[warm] Forgotten isn't closed. It's still public, still linked, still collectable.",
  "/audio/wren/m16-ext-s3-forget-hint.mp3":
    "[warm] Is the old account any less public after this?",
  "/audio/wren/m16-ext-s3-score.mp3":
    "[warm] The score was never a link. Deleting it leaves every thread where it was.",
  "/audio/wren/m16-ext-s3-score-hint.mp3":
    "[warm] Did the audit flag the score at all?",
  "/audio/wren/m16-ext-s3-silent.mp3":
    "[warm] Silence doesn't cut a thing. The old links stay, and his trail says nothing for him.",
  "/audio/wren/m16-ext-s3-silent-hint.mp3":
    "[warm] Look at the audit. Would any of those links change?",
  "/audio/wren/m16-ext-s3-rocket.mp3":
    "[warm] A good track, on purpose. Something he's proud of, with no map pin attached.",
  "/audio/wren/m16-ext-s3-rocket-hint.mp3":
    "[warm] Not every move is about cutting. What does this one add to his trail?",
  "/audio/wren/m16-ext-s3-game.mp3":
    "[warm] Projects and wins he's proud of. That's the story he wants people to read.",
  "/audio/wren/m16-ext-s3-game-hint.mp3":
    "[warm] This one adds something. Is it a clue, or a story he'd choose to tell?",
  "/audio/wren/m16-ext-s3-solved.mp3":
    "[warm] Sorted. Four links cut, two good tracks left on purpose, and three moves that changed nothing. The file falls apart, and the trail tells his story. Run this check twice a year, Agent.",

  // The agent debrief: each question, then the reason for every option
  "/audio/wren/m16-ext-q1.mp3":
    "[warm] The puzzle game still worked after he said no. So what was the tracking for?",
  "/audio/wren/m16-ext-q1-1.mp3":
    "[warm] Speed has nothing to do with it. The game ran fine without it. Have another go.",
  "/audio/wren/m16-ext-q1-2.mp3":
    "[warm] Right. Free apps sell what you do. Saying no kept his habits off the market.",
  "/audio/wren/m16-ext-q1-3.mp3":
    "[warm] It watches other apps. It doesn't fix them. Have another go.",
  "/audio/wren/m16-ext-q1-4.mp3":
    "[warm] His scores were safe either way. Tracking is about his habits. Have another go.",

  "/audio/wren/m16-ext-q2.mp3":
    "[warm] His names were all different. Why could a collector still link his apps?",
  "/audio/wren/m16-ext-q2-1.mp3":
    "[warm] Right. A name is one thread, not the only one. A face and a line of text link just as well.",
  "/audio/wren/m16-ext-q2-2.mp3":
    "[warm] They can't. Different names did cut that thread. Other things were still the same. Have another go.",
  "/audio/wren/m16-ext-q2-3.mp3":
    "[warm] Nothing says so. The match came from his own photo and bio. Have another go.",
  "/audio/wren/m16-ext-q2-4.mp3":
    "[warm] Passwords aren't public. The links were things anyone could see. Have another go.",

  "/audio/wren/m16-ext-q3.mp3":
    "[warm] Why close the old account, instead of just forgetting about it?",
  "/audio/wren/m16-ext-q3-1.mp3":
    "[warm] They don't. His was still there, years later. Have another go.",
  "/audio/wren/m16-ext-q3-2.mp3":
    "[warm] It doesn't bring anything back. It stops the account feeding his file. Have another go.",
  "/audio/wren/m16-ext-q3-3.mp3":
    "[warm] A forgotten password doesn't lock anything away. The account stays public. Have another go.",
  "/audio/wren/m16-ext-q3-4.mp3":
    "[warm] Right. Forgotten isn't closed. A dead door keeps feeding the file until it's shut.",

  "/audio/wren/m16-ext-q4.mp3":
    "[warm] Why post the rocket project, instead of posting nothing at all?",
  "/audio/wren/m16-ext-q4-1.mp3":
    "[warm] That isn't it. An empty trail just says nothing for him. Have another go.",
  "/audio/wren/m16-ext-q4-2.mp3":
    "[warm] They don't ignore anyone. The point is what his trail says. Have another go.",
  "/audio/wren/m16-ext-q4-3.mp3":
    "[warm] Right. Schools, clubs, future Jamie. The trail talks, so make it say what he picks.",
  "/audio/wren/m16-ext-q4-4.mp3":
    "[warm] Posts don't shrink files. Cutting links does. Good tracks are about the story. Have another go.",

  "/audio/wren/m16-ext-q5.mp3":
    "[warm] Deleting the racing score changed nothing. Why did cutting links matter so much more?",
  "/audio/wren/m16-ext-q5-1.mp3":
    "[warm] The score was public. It just isn't worth anything to a buyer. Have another go.",
  "/audio/wren/m16-ext-q5-2.mp3":
    "[warm] Right. Linked crumbs are a person. Unlinked scraps could be anyone.",
  "/audio/wren/m16-ext-q5-3.mp3":
    "[warm] Links are what collectors look for first. That's why cutting them works. Have another go.",
  "/audio/wren/m16-ext-q5-4.mp3":
    "[warm] It's allowed. It just doesn't help when the post was never a link. Have another go.",
};
