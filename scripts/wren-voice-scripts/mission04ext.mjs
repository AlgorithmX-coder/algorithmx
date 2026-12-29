/**
 * WREN's spoken scripts for the Case 04 extension ("The Scrapbook"),
 * separate from the on-screen text in app/explorers/extensions/case04.ts.
 * Same standard as mission01ext.mjs: one [tag] at the start by role, complete
 * sentences, and the SAME words as the screen. Every piece of answer feedback
 * and each debrief question is spoken too; those lines are built from the
 * content by app/explorers/extensions/voice.ts, and content.test.ts checks
 * every one here word for word, and that its clip is recorded.
 *
 * Record: node --env-file=.env.local scripts/generate-explorers-wren-mission.mjs 04ext --takes 1
 * (add --only <clip> or --skip <clip,clip> to leave signed-off clips alone)
 */
export const mission04extVoiceScripts = {
  "/audio/wren/m04-ext-briefing.mp3":
    "[warm] Welcome back, Agent. You closed The Puzzle You Posted, but PACKRAT has started a new scrapbook. Theo, a volunteer, asked ARC to audit his posts before PACKRAT gets to them. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",

  "/audio/wren/m04-ext-s1.mp3":
    "[warm] Theo said yes to an ARC audit, so we can read his posts the way PACKRAT does. First, tap every leak hiding in his new photo. Then scrub the post he's about to put up. Leave the harmless bits alone.",

  "/audio/wren/m04-ext-s2.mp3":
    "[warm] Now for the rest of Theo's crumbs, from his posts and the fun quizzes he joined in. Sort each one. Is it harmless, a security answer, or a where and when?",

  "/audio/wren/m04-ext-s3.mp3":
    "[warm] Last stage, Agent. ARC's audit file on Theo is back, and he's shocked by what's in it. Help him starve the nest, one step at a time.",

  "/audio/wren/m04-ext-debrief.mp3":
    "[proud] That's PACKRAT's scrapbook left empty, Agent. You read the photo, sorted the crumbs, and starved the nest in the right order. He can only keep what's left lying out. Extension done.",

  // Stage 1, read the photo, scrub the post (tap the giveaways): every piece of feedback, then the closing line
  "/audio/wren/m04-ext-s1-grin.mp3":
    "[warm] That's what he pointed the camera at. A smile and a bike don't tell a stranger where to find him.",
  "/audio/wren/m04-ext-s1-door.mp3":
    "[warm] A house number, right behind him. Add the street, and it's his front door on a map.",
  "/audio/wren/m04-ext-s1-parcel.mp3":
    "[warm] The label names his street. Nobody typed it, but it's in the photo for anyone to read.",
  "/audio/wren/m04-ext-s1-crest.mp3":
    "[warm] The crest names his school, with no caption needed.",
  "/audio/wren/m04-ext-s1-sky.mp3":
    "[warm] Just a nice sky. There's nothing in it a stranger can use.",
  "/audio/wren/m04-ext-s1-tag.mp3":
    "[warm] His phone tagged the exact spot by itself. That spot is his home.",
  "/audio/wren/m04-ext-s1-caption.mp3":
    "[warm] The only words he wrote, and they're just a feeling. Feelings give a stranger nothing.",
  "/audio/wren/m04-ext-s1-bike-done.mp3":
    "[warm] Four leaks, and none of them in the caption he wrote. The door number, the parcel label, the crest and the silent tag. Now for the post he's about to put up.",
  "/audio/wren/m04-ext-s1-nervous.mp3":
    "[warm] A feeling. Nerves and excitement give a stranger nothing. Keep it.",
  "/audio/wren/m04-ext-s1-first.mp3":
    "[warm] Proud news, with no place and no time. On its own, it's safe to keep.",
  "/audio/wren/m04-ext-s1-pool.mp3":
    "[warm] That's a where. It names the exact building he'll be in. Black it out.",
  "/audio/wren/m04-ext-s1-time.mp3":
    "[warm] That's a when, down to the hour. With the pool, it puts a stranger in the stands.",
  "/audio/wren/m04-ext-s1-luck.mp3":
    "[warm] Friendly and harmless. Nobody can find him with that.",
  "/audio/wren/m04-ext-s1-lockers.mp3":
    "[warm] An open invite to meet him in person, at a set place and time. Black it out.",
  "/audio/wren/m04-ext-s1-solved.mp3":
    "[warm] Photo read and post scrubbed. Four leaks hid in the photo's background and tag, and three in the post. The feeling stays, and the map is gone.",

  // Stage 2, sort the crumbs (one pile each): every piece of feedback, then the closing line
  "/audio/wren/m04-ext-s2-elf.mp3":
    "[warm] His first pet and his birth month are classic security answers. A silly name doesn't hide them.",
  "/audio/wren/m04-ext-s2-elf-hint.mp3":
    "[warm] Look again. What real facts did the quiz ask him to add together?",
  "/audio/wren/m04-ext-s2-training.mp3":
    "[warm] A place, a day and a time, in public. That's the crumb that could put a stranger at the poolside.",
  "/audio/wren/m04-ext-s2-training-hint.mp3":
    "[warm] Look again. Does it tell anyone where he'll be, and when?",
  "/audio/wren/m04-ext-s2-pizza.mp3":
    "[warm] An opinion about pizza. It unlocks nothing, and it finds nobody.",
  "/audio/wren/m04-ext-s2-pizza-hint.mp3":
    "[warm] Look again. Is this a real fact about his life, or just a bit of fun?",
  "/audio/wren/m04-ext-s2-spy.mp3":
    "[warm] A birth town and a first school are past facts, not where he is now. They're exactly what an app asks to reset an account.",
  "/audio/wren/m04-ext-s2-spy-hint.mp3":
    "[warm] Look again. Would this find him today, or unlock his accounts?",
  "/audio/wren/m04-ext-s2-dogs.mp3":
    "[warm] An opinion about animals, not his pet's name. Opinions unlock nothing.",
  "/audio/wren/m04-ext-s2-dogs-hint.mp3":
    "[warm] Look again. Does it give away a real name, place or date?",
  "/audio/wren/m04-ext-s2-skate.mp3":
    "[warm] A live where and when. Anyone reading it knows where he is right now, and for how long.",
  "/audio/wren/m04-ext-s2-skate-hint.mp3":
    "[warm] Look again. Where is he, and until when?",
  "/audio/wren/m04-ext-s2-wizard.mp3":
    "[warm] The colour is harmless, but a mum's maiden name is a classic security answer. One real fact is enough.",
  "/audio/wren/m04-ext-s2-wizard-hint.mp3":
    "[warm] Look again. Check each half of the quiz. Is either half a real fact?",
  "/audio/wren/m04-ext-s2-update.mp3":
    "[warm] An opinion about a game update. There's nothing in it a stranger can use.",
  "/audio/wren/m04-ext-s2-update-hint.mp3":
    "[warm] Look again. Is there a real fact about Theo in it at all?",
  "/audio/wren/m04-ext-s2-gates.mp3":
    "[warm] His school, and the time he walks out of its gates. That's a where and when, every school day.",
  "/audio/wren/m04-ext-s2-gates-hint.mp3":
    "[warm] Look again. Does it say where he'll be on a school day, and at what time?",
  "/audio/wren/m04-ext-s2-solved.mp3":
    "[warm] Nine crumbs, three piles. Three harmless opinions, three security answers dressed up as fun, and three that say where and when. That's the trail PACKRAT would stack into a file.",

  // Stage 3, starve the nest (helping a friend): every piece of feedback, then the closing line
  "/audio/wren/m04-ext-s3-first-1.mp3":
    "[warm] Theo deletes it. Nobody new can read where he'll be on Thursday, or when. Right. A where and when could put a stranger in front of him. That always comes down first.",
  "/audio/wren/m04-ext-s3-first-2.mp3":
    "[warm] The quiz answer goes, but the training comment stays up, still telling anyone where he'll be on Thursday. Security answers matter, and they come down next. A where and when comes first. Try this step again.",
  "/audio/wren/m04-ext-s3-first-3.mp3":
    "[warm] The silly photo goes, and the training comment stays up for anyone to read. Embarrassing isn't the same as dangerous. Start with the crumb that could put a stranger in front of him. Try this step again.",
  "/audio/wren/m04-ext-s3-first-4.mp3":
    "[warm] Theo loses every photo and every friend, and anything already copied from his posts stays copied. Panic isn't a plan. Deleting everything can't unbuild a file. Scrub by priority instead. Try this step again.",
  "/audio/wren/m04-ext-s3-audit-1.mp3":
    "[warm] The embarrassing posts go, but the ones with his street and his school stay up. Embarrassing isn't the same as dangerous. Look at each post the way PACKRAT would. Try this step again.",
  "/audio/wren/m04-ext-s3-audit-2.mp3":
    "[warm] The old posts are still there, one scroll down, and the new ones add fresh crumbs. Burying doesn't delete anything. It just adds more crumbs to the pile. Try this step again.",
  "/audio/wren/m04-ext-s3-audit-3.mp3":
    "[warm] Nobody does. The crumbs sit in public all month. Nobody else checks his posts for him. He has to look himself. Try this step again.",
  "/audio/wren/m04-ext-s3-audit-4.mp3":
    "[warm] Theo checks each post's background, its tags, and any where or when. He finds the bike photo and the skate park story. Right. You can't scrub what you haven't spotted. Audit first, then take down what you find.",
  "/audio/wren/m04-ext-s3-tags-1.mp3":
    "[warm] The picture is smaller, and the hidden tag still pins his home. Cropping doesn't touch the location tag, or the door number. Try this step again.",
  "/audio/wren/m04-ext-s3-tags-2.mp3":
    "[warm] The caption changes, and the tag still points at his front door. A caption changes nothing PACKRAT reads. The tag and the background still give the place away. Try this step again.",
  "/audio/wren/m04-ext-s3-tags-3.mp3":
    "[warm] His phone stops stapling a spot onto every photo. He takes the bike photo down too, because of the door and the label. Right. One setting closes the silent leak. The background still needs checking before each post.",
  "/audio/wren/m04-ext-s3-tags-4.mp3":
    "[warm] The photo goes up a day late, still tagged with his home. Waiting changes when he posts, not where the tag points. Turn location tags off. Try this step again.",
  "/audio/wren/m04-ext-s3-private-1.mp3":
    "[warm] More likes, and every new crumb goes straight to anyone who's looking. Likes aren't worth a file. Personal accounts go private. Try this step again.",
  "/audio/wren/m04-ext-s3-private-2.mp3":
    "[warm] Now only people Theo has said yes to can see his posts. Right. Private works when you're picky about who gets in.",
  "/audio/wren/m04-ext-s3-private-3.mp3":
    "[warm] It says private, but a stranger's request gets accepted along with everyone else's. Private only works if he's picky. Accepting everyone lets anyone in, PACKRAT included. Try this step again.",
  "/audio/wren/m04-ext-s3-private-4.mp3":
    "[warm] A new picture, and every post is still open to anyone. A picture doesn't change who can read his posts. Going private does. Try this step again.",
  "/audio/wren/m04-ext-s3-handle-1.mp3":
    "[warm] Now the same thread runs through every app, with a birthday tied on. That's still one thread, and now it hands over a security answer too. Try this step again.",
  "/audio/wren/m04-ext-s3-handle-2.mp3":
    "[warm] One search for the handle finds his photos, his game and the forum. That's the exact thread PACKRAT pulls. One name links every crumb. Try this step again.",
  "/audio/wren/m04-ext-s3-handle-3.mp3":
    "[warm] His game name no longer leads to his photos, or to the swim forum. Right. Different handles break the thread, so one name can't link everything.",
  "/audio/wren/m04-ext-s3-handle-4.mp3":
    "[warm] A longer handle is still one handle, on every app. Length doesn't matter here. Using the same name everywhere does. Try this step again.",
  "/audio/wren/m04-ext-s3-solved.mp3":
    "[warm] The nest is starved. The where and when came down first, then he checked every post, turned location tags off, went private and cut the thread. PACKRAT has nothing new to stack.",

  // The agent debrief: each question, then the reason for every option
  "/audio/wren/m04-ext-q1.mp3":
    "[warm] None of Theo's crumbs said much on its own. So how did ARC's audit build a whole file on him in one evening?",
  "/audio/wren/m04-ext-q1-1.mp3":
    "[warm] Nobody broke in anywhere. Every crumb in the file came from a public post. Have another go.",
  "/audio/wren/m04-ext-q1-2.mp3":
    "[warm] Right. Each crumb was harmless alone. Stacked, and linked by one handle, they made a file.",
  "/audio/wren/m04-ext-q1-3.mp3":
    "[warm] No single post told the whole story. The file only appears once the crumbs are stacked. Have another go.",
  "/audio/wren/m04-ext-q1-4.mp3":
    "[warm] Nobody was asked anything. Theo's own public posts were enough. Have another go.",
  "/audio/wren/m04-ext-q2.mp3":
    "[warm] Theo's caption only said new wheels, so happy. Why did his bike photo still give so much away?",
  "/audio/wren/m04-ext-q2-1.mp3":
    "[warm] A longer caption wouldn't help. The leaks were in the picture, not the words. Have another go.",
  "/audio/wren/m04-ext-q2-2.mp3":
    "[warm] The bike wasn't the leak. It was what sat behind it, and the tag underneath. Have another go.",
  "/audio/wren/m04-ext-q2-3.mp3":
    "[warm] The time didn't matter. The door, the label, the crest and the tag did. Have another go.",
  "/audio/wren/m04-ext-q2-4.mp3":
    "[warm] Right. He checked the smile. The door number, the parcel label, the crest and the silent tag gave him away.",
  "/audio/wren/m04-ext-q3.mp3":
    "[warm] The wizard name quiz asked for a favourite colour and a mum's maiden name. Why did it still go in the security answer pile?",
  "/audio/wren/m04-ext-q3-1.mp3":
    "[warm] Right. The colour was harmless, but a mum's maiden name is a classic security answer.",
  "/audio/wren/m04-ext-q3-2.mp3":
    "[warm] Not every quiz about family is unsafe. The trap is a real fact that unlocks accounts. Have another go.",
  "/audio/wren/m04-ext-q3-3.mp3":
    "[warm] Banks don't ask for your favourite colour. The maiden name was the problem. Have another go.",
  "/audio/wren/m04-ext-q3-4.mp3":
    "[warm] Anyone can post a quiz. What matters is the fact it asks you to hand over. Have another go.",
  "/audio/wren/m04-ext-q4.mp3":
    "[warm] Theo had five minutes before training. Why did the training comment come down before the elf name quiz?",
  "/audio/wren/m04-ext-q4-1.mp3":
    "[warm] Age isn't the test. Danger is, and a where and when is the most dangerous crumb. Have another go.",
  "/audio/wren/m04-ext-q4-2.mp3":
    "[warm] Both were easy to delete. The order came from which one could hurt most. Have another go.",
  "/audio/wren/m04-ext-q4-3.mp3":
    "[warm] Right. A real place and time beats every other leak. The quiz answer could come down after it.",
  "/audio/wren/m04-ext-q4-4.mp3":
    "[warm] It wasn't harmless. A first pet and a birth month are security answers. It just comes second. Have another go.",
  "/audio/wren/m04-ext-q5.mp3":
    "[warm] Theo used one handle on his photos, his game and the swim forum. Why did a different handle on each app help so much?",
  "/audio/wren/m04-ext-q5-1.mp3":
    "[warm] Followers don't matter here. What matters is what links his accounts. Have another go.",
  "/audio/wren/m04-ext-q5-2.mp3":
    "[warm] Right. One handle let PACKRAT pull every crumb from every app. Different handles break the link.",
  "/audio/wren/m04-ext-q5-3.mp3":
    "[warm] He reads anything public. Adding numbers keeps the same thread. Have another go.",
  "/audio/wren/m04-ext-q5-4.mp3":
    "[warm] His friends can still find him. It only stops one name linking everything. Have another go.",
};
