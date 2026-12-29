/**
 * WREN's spoken scripts for the Case 20 extension ("The Last Board"),
 * separate from the on-screen text in app/explorers/extensions/case20.ts.
 * Same standard as mission01ext.mjs: one [tag] at the start by role, complete
 * sentences, and the SAME words as the screen. Every piece of answer feedback
 * and each debrief question is spoken too; those lines are built from the
 * content by app/explorers/extensions/voice.ts, and content.test.ts checks
 * every one here word for word, and that its clip is recorded.
 *
 * Record: node --env-file=.env.local scripts/generate-explorers-wren-mission.mjs 20ext --takes 1 --no-retake
 * (add --only <clip> or --skip <clip,clip> to leave signed-off clips alone)
 */
export const mission20extVoiceScripts = {
  "/audio/wren/m20-ext-briefing.mp3":
    "[warm] Welcome back, Agent. You closed Signal Zero, but the coordinator left one last campaign queued up, and it's aimed at you. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",
  "/audio/wren/m20-ext-s1.mp3":
    "[warm] First, the last lure. It's built from true things about you, so it will feel real. Tap every line that gives it away, then do the same in the trainee group chat.",
  "/audio/wren/m20-ext-s2.mp3":
    "[warm] Now the board. Is tonight's bait one campaign, or a coincidence? Sort every clue. Does it point to one hand, or is it just noise?",
  "/audio/wren/m20-ext-s3.mp3":
    "[warm] Last stage, Agent, and the last calls of the programme. Make each one the way an analyst would, then pick the reason why.",
  "/audio/wren/m20-ext-debrief.mp3":
    "[proud] That's the last board, Agent. You saw through bait built from your own story, read the pattern, and finished it the way an analyst does. The skills made you capable. The Code made you trustworthy. Extension done.",

  // Stage 1, the last lure (spot): every piece of feedback, then the closing line
  "/audio/wren/m20-ext-s1-new.mp3":
    "[warm] A new account is the oldest cover there is. Anyone can claim to be anyone. Check another way, through ARC itself.",
  "/audio/wren/m20-ext-s1-cases.mp3":
    "[warm] True, and that's the trap. Real details lower your guard, but they prove nothing about who sent them.",
  "/audio/wren/m20-ext-s1-sign.mp3":
    "[warm] A sign-in link, from a new account. Never sign in from a link. Go to the real app yourself.",
  "/audio/wren/m20-ext-s1-rank.mp3":
    "[warm] True again. Knowing things about you isn't the same as being someone you trust.",
  "/audio/wren/m20-ext-s1-code.mp3":
    "[warm] A code is a key. Nobody real ever asks for it, not even WREN.",
  "/audio/wren/m20-ext-s1-clock.mp3":
    "[warm] Fear and a clock, together. The rush is there to stop you checking.",
  "/audio/wren/m20-ext-s1-secret.mp3":
    "[warm] Secrecy cuts you off from the people who would check. That's a lever, not a reason.",
  "/audio/wren/m20-ext-s1-dm-done.mp3":
    "[warm] Five giveaways: the new account, the link, the code, the clock and the secret. The true details were the bait. Now the trainee group chat, where the same campaign is busy.",
  "/audio/wren/m20-ext-s1-prize.mp3":
    "[warm] A prize for everyone, a link and a clock. That's the oldest hook there is.",
  "/audio/wren/m20-ext-s1-notes.mp3":
    "[warm] An ordinary note, pointing to the place you already use. It asks for nothing.",
  "/audio/wren/m20-ext-s1-quiz.mp3":
    "[warm] Birthdays and first pets are the answers to reset questions. That quiz is building a file on you.",
  "/audio/wren/m20-ext-s1-hard.mp3":
    "[warm] Just a trainee chatting. Nothing to tap, and nothing to send.",
  "/audio/wren/m20-ext-s1-shot.mp3":
    "[warm] A screenshot is a claim, never proof. Check ARC's own page in a second tab.",
  "/audio/wren/m20-ext-s1-football.mp3":
    "[warm] Plans for lunch. It wants nothing from anyone.",
  "/audio/wren/m20-ext-s1-solved.mp3":
    "[warm] Three more: the prize, the quiz and the screenshot. The other three posts were just trainees being trainees. That's eight giveaways in one evening. Time to read the board.",

  // Stage 2, read the board (sort): every piece of feedback, then the closing line
  "/audio/wren/m20-ext-s2-window.mp3":
    "[warm] One tight window. Four messages, one schedule.",
  "/audio/wren/m20-ext-s2-window-hint.mp3":
    "[warm] Is this something they share, or something on its own?",
  "/audio/wren/m20-ext-s2-site.mp3":
    "[warm] The same last two chunks, so the same owner. One site is behind both.",
  "/audio/wren/m20-ext-s2-site-hint.mp3":
    "[warm] Read the two chunks. Do these two share an owner?",
  "/audio/wren/m20-ext-s2-targets.mp3":
    "[warm] The same targets, picked off one list. That's a plan, not luck.",
  "/audio/wren/m20-ext-s2-targets-hint.mp3":
    "[warm] Were these sent to just anyone, or to a chosen few?",
  "/audio/wren/m20-ext-s2-goal.mp3":
    "[warm] Follow the benefit. Every road leads into your account, so it all pays into one pocket.",
  "/audio/wren/m20-ext-s2-goal-hint.mp3":
    "[warm] Ask who gains. Do they all want the same kind of thing?",
  "/audio/wren/m20-ext-s2-trainers.mp3":
    "[warm] Months ago, sent to everyone, and wanting nothing from ARC. That's noise.",
  "/audio/wren/m20-ext-s2-trainers-hint.mp3":
    "[warm] Does it share a time, a tool or a target with tonight's four?",
  "/audio/wren/m20-ext-s2-freeze.mp3":
    "[warm] One glitch, on its own. Nothing ties it to the others.",
  "/audio/wren/m20-ext-s2-freeze-hint.mp3":
    "[warm] Is this one thing on its own, or part of a pattern?",
  "/audio/wren/m20-ext-s2-level.mp3":
    "[warm] Real, a month old, and sent to every player. It shares nothing with tonight.",
  "/audio/wren/m20-ext-s2-level-hint.mp3":
    "[warm] Real or not, does it share a time, a site or a target with tonight?",
  "/audio/wren/m20-ext-s2-dentist.mp3":
    "[warm] A mix-up, sent to one person, asking for nothing. That's noise.",
  "/audio/wren/m20-ext-s2-dentist-hint.mp3":
    "[warm] Is this part of tonight, or just a mix-up?",
  "/audio/wren/m20-ext-s2-solved.mp3":
    "[warm] Board read. Four clues share a time, a site, a target list and a goal. Four are just noise. Tonight's bait is one campaign, run by one hand.",

  // Stage 3, finish it right (verdict): every piece of feedback, then the closing line
  "/audio/wren/m20-ext-s3-yes.mp3":
    "[warm] Right. Now, why?",
  "/audio/wren/m20-ext-s3-system-no.mp3":
    "[warm] Not quite. Think about the Code. It doesn't switch off for a crook.",
  "/audio/wren/m20-ext-s3-system-1.mp3":
    "[warm] It isn't, without permission. The Code holds against crooks too.",
  "/audio/wren/m20-ext-s3-system-2.mp3":
    "[warm] Slower, maybe. But clean evidence is how the case actually stands up.",
  "/audio/wren/m20-ext-s3-system-3.mp3":
    "[warm] Right. Clean evidence goes to the people whose job it is. You never become what you're fighting.",
  "/audio/wren/m20-ext-s3-system-4.mp3":
    "[warm] Maybe they can. That isn't why. The reason is who you would become.",
  "/audio/wren/m20-ext-s3-taunt-no.mp3":
    "[warm] Not quite. Ask yourself who wants you to hit back.",
  "/audio/wren/m20-ext-s3-taunt-1.mp3":
    "[warm] Right. The temptation is the trap. Keep the message as evidence, and stay who you are.",
  "/audio/wren/m20-ext-s3-taunt-2.mp3":
    "[warm] It won't. Every reply keeps them talking, and tells them you're listening.",
  "/audio/wren/m20-ext-s3-taunt-3.mp3":
    "[warm] They can. Keeping the message means it goes in the file, and gets reported.",
  "/audio/wren/m20-ext-s3-taunt-4.mp3":
    "[warm] Winning isn't the point. Hitting back is wrong, whoever wins.",
  "/audio/wren/m20-ext-s3-clever-no.mp3":
    "[warm] Not quite. Silence or agreement lets the idea stand. Say what is true.",
  "/audio/wren/m20-ext-s3-clever-1.mp3":
    "[warm] Getting caught isn't the point. The idea itself is the danger.",
  "/audio/wren/m20-ext-s3-clever-2.mp3":
    "[warm] That's the exact lie the coordinator told himself. The rules apply to everyone.",
  "/audio/wren/m20-ext-s3-clever-3.mp3":
    "[warm] Maybe, but trouble isn't the point. Think about where that idea leads.",
  "/audio/wren/m20-ext-s3-clever-4.mp3":
    "[warm] Right. The coordinator trained where you trained. Skill is what you can do. The Code is what you will do.",
  "/audio/wren/m20-ext-s3-solved.mp3":
    "[warm] Three calls, all made right. Evidence handed over, the taunt kept for the file, and the Code said out loud. You finished it the way an analyst does.",

  // The agent debrief: each question, then the reason for every option
  "/audio/wren/m20-ext-q1.mp3":
    "[warm] The message knew your cases and your new rank. Why wasn't that proof it came from WREN?",
  "/audio/wren/m20-ext-q1-1.mp3":
    "[warm] There's no rule about the time. The point is what it knew, and what it asked for. Have another go.",
  "/audio/wren/m20-ext-q1-2.mp3":
    "[warm] It didn't guess. It knew true things, and true things are easy to collect. Have another go.",
  "/audio/wren/m20-ext-q1-3.mp3":
    "[warm] How long it is proves nothing. Real details can be in anything. Have another go.",
  "/audio/wren/m20-ext-q1-4.mp3":
    "[warm] Right. Knowing things about you is not the same as being someone you trust. Check another way.",

  "/audio/wren/m20-ext-q2.mp3":
    "[warm] Why does asking for your code give a message away, whoever the sender says they are?",
  "/audio/wren/m20-ext-q2-1.mp3":
    "[warm] However long they last, a code is a key. Nobody real asks for one. Have another go.",
  "/audio/wren/m20-ext-q2-2.mp3":
    "[warm] Right. The code is the second lock. Hand it over, and both locks are open.",
  "/audio/wren/m20-ext-q2-3.mp3":
    "[warm] Nobody real asks for either. Both are keys. Have another go.",
  "/audio/wren/m20-ext-q2-4.mp3":
    "[warm] Who sends it doesn't matter. Who asks for it does. Have another go.",

  "/audio/wren/m20-ext-q3.mp3":
    "[warm] The frozen tablet was noise. Why weren't the four shared clues noise too?",
  "/audio/wren/m20-ext-q3-1.mp3":
    "[warm] Right. Same time, same site, same targets, same goal. One clue is noise. Shared clues are a story.",
  "/audio/wren/m20-ext-q3-2.mp3":
    "[warm] Noise can be about anything. It's what the clues share that matters. Have another go.",
  "/audio/wren/m20-ext-q3-3.mp3":
    "[warm] Everyone makes mistakes. And the clues weren't about trainees. They were about the bait. Have another go.",
  "/audio/wren/m20-ext-q3-4.mp3":
    "[warm] Four things with nothing in common are still noise. Sharing is what counts. Have another go.",

  "/audio/wren/m20-ext-q4.mp3":
    "[warm] You could have switched the system off yourself. Why hand the evidence over instead?",
  "/audio/wren/m20-ext-q4-1.mp3":
    "[warm] Feelings aren't the reason. The Code is. Have another go.",
  "/audio/wren/m20-ext-q4-2.mp3":
    "[warm] Speed isn't it. Breaking in is wrong, however fast. Have another go.",
  "/audio/wren/m20-ext-q4-3.mp3":
    "[warm] Right. Fighting a rule-breaker by breaking the rules just makes two of them.",
  "/audio/wren/m20-ext-q4-4.mp3":
    "[warm] It isn't about fun. It's about staying who you are. Have another go.",

  "/audio/wren/m20-ext-q5.mp3":
    "[warm] The coordinator trained where you trained. What does that teach you?",
  "/audio/wren/m20-ext-q5-1.mp3":
    "[warm] Not at all. Training plus the Code keeps you right. Have another go.",
  "/audio/wren/m20-ext-q5-2.mp3":
    "[warm] He was one of ours. Training alone guarantees nothing. Have another go.",
  "/audio/wren/m20-ext-q5-3.mp3":
    "[warm] Keep the skills. Keep the Code even harder. Have another go.",
  "/audio/wren/m20-ext-q5-4.mp3":
    "[warm] Right. Staying good isn't something you finish. It's a choice you keep making, and you'll keep making it well.",
};
