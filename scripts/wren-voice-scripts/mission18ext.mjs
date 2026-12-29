/**
 * WREN's spoken scripts for the Case 18 extension ("The Small Ask"),
 * separate from the on-screen text in app/explorers/extensions/case18.ts.
 * Same standard as mission01ext.mjs: one [tag] at the start by role, complete
 * sentences, and the SAME words as the screen. Every piece of answer feedback
 * and each debrief question is spoken too; those lines are built from the
 * content by app/explorers/extensions/voice.ts, and content.test.ts checks
 * every one here word for word, and that its clip is recorded.
 *
 * Record: node --env-file=.env.local scripts/generate-explorers-wren-mission.mjs 18ext --takes 1 --no-retake
 * (add --only <clip> or --skip <clip,clip> to leave signed-off clips alone)
 */
export const mission18extVoiceScripts = {
  "/audio/wren/m18-ext-briefing.mp3":
    "[warm] Welcome back, Agent. You closed Black Hat, but the recruiter is fishing again, and this time he's watching Omar. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",
  "/audio/wren/m18-ext-s1.mp3":
    "[warm] First, the hats. Nine people, all with real skills. For each one, ask two questions. Did they have permission? And were they trying to help, or to take? Then sort them.",
  "/audio/wren/m18-ext-s2.mp3":
    "[warm] Now the offers. Three have reached Omar this week. Some offers are honest, and some are cons. Make the smart call on each one, then pick the reason why.",
  "/audio/wren/m18-ext-s3.mp3":
    "[warm] Last stage, Agent. The recruiter has come back with his small ask, and Omar has forwarded it to you. Help him out, one step at a time.",
  "/audio/wren/m18-ext-debrief.mp3":
    "[proud] Line held, Agent. You sorted the hats, read the offers, and helped Omar refuse the small ask and walk out the exit. Your skills are real, and so is your line. Extension done.",

  // Stage 1, which hat? (sort): every piece of feedback, then the closing line
  "/audio/wren/m18-ext-s1-club.mp3":
    "[warm] Asked to test, and they reported what they found. Permission and helping, so that's a white hat.",
  "/audio/wren/m18-ext-s1-club-hint.mp3":
    "[warm] Look for two things. Did they have permission? And what did they do with what they found?",
  "/audio/wren/m18-ext-s1-library.mp3":
    "[warm] He didn't go poking, and he didn't use it. Telling the owner quietly is responsible disclosure, the mark of a white hat.",
  "/audio/wren/m18-ext-s1-library-hint.mp3":
    "[warm] He found it by accident. What matters is what he did next, and who he told.",
  "/audio/wren/m18-ext-s1-testers.mp3":
    "[warm] Invited by GameHub, and she reported the glitch to them. Permission, then a report. White hat.",
  "/audio/wren/m18-ext-s1-testers-hint.mp3":
    "[warm] Who invited her in? And where did the glitch go once she found it?",
  "/audio/wren/m18-ext-s1-cafe.mp3":
    "[warm] Nothing broken, but nobody said yes. Poking uninvited is grey hat, and still against the rules.",
  "/audio/wren/m18-ext-s1-cafe-hint.mp3":
    "[warm] Breaking nothing isn't the test. Did the owner ever say yes?",
  "/audio/wren/m18-ext-s1-admin.mp3":
    "[warm] A good plan, done the wrong way round. Testing first without permission is grey hat. Report it, and don't try it.",
  "/audio/wren/m18-ext-s1-admin-hint.mp3":
    "[warm] He means well. But did anyone give him permission to try?",
  "/audio/wren/m18-ext-s1-poke.mp3":
    "[warm] Curious, uninvited, and no harm meant. That's the risky middle. Grey hat, and still off limits.",
  "/audio/wren/m18-ext-s1-poke-hint.mp3":
    "[warm] He didn't take anything. Was he invited, though?",
  "/audio/wren/m18-ext-s1-skins.mp3":
    "[warm] No permission, and out to take. That's black hat, and it's a crime.",
  "/audio/wren/m18-ext-s1-skins-hint.mp3":
    "[warm] Ask both questions. Permission? And was he helping, or taking?",
  "/audio/wren/m18-ext-s1-posts.mp3":
    "[warm] No permission, and out to hurt her. Black hat, aimed at a person.",
  "/audio/wren/m18-ext-s1-posts-hint.mp3":
    "[warm] Was this to help her, or to hurt her? And did she ever say yes?",
  "/audio/wren/m18-ext-s1-list.mp3":
    "[warm] In without permission, and taking data to sell. That's a black hat.",
  "/audio/wren/m18-ext-s1-list-hint.mp3":
    "[warm] What was he trying to do with what he took?",
  "/audio/wren/m18-ext-s1-solved.mp3":
    "[warm] Nine sorted. Three white hats, with permission or a quiet report. Three grey hats, poking uninvited. Three black hats, out to take or to hurt. The skill was never the difference. Permission and intent were.",

  // Stage 2, honest or a con? (verdict): every piece of feedback, then the closing line
  "/audio/wren/m18-ext-s2-yes.mp3":
    "[warm] Right. Now, why?",
  "/audio/wren/m18-ext-s2-codeclub-no.mp3":
    "[warm] Not quite. Check it for the red flags. Is anything secret, rushed, or paying for access?",
  "/audio/wren/m18-ext-s2-codeclub-1.mp3":
    "[warm] They can. Cons come on paper too. What makes this one honest is who it lets in on it.",
  "/audio/wren/m18-ext-s2-codeclub-2.mp3":
    "[warm] Not because it's at a library. Because it names the people, and it wants a parent to know.",
  "/audio/wren/m18-ext-s2-codeclub-3.mp3":
    "[warm] Right. An honest offer survives daylight. It says who it is, and it welcomes an adult.",
  "/audio/wren/m18-ext-s2-codeclub-4.mp3":
    "[warm] Being the right age proves nothing. A con can aim at his age too.",
  "/audio/wren/m18-ext-s2-crew-no.mp3":
    "[warm] Not quite. Read the words slowly. What is each line trying to make Omar feel?",
  "/audio/wren/m18-ext-s2-crew-1.mp3":
    "[warm] Right. Three levers in one message. A real chance doesn't need to butter him up, or swear him to silence.",
  "/audio/wren/m18-ext-s2-crew-2.mp3":
    "[warm] They can send them. What matters is what the message is pulling on.",
  "/audio/wren/m18-ext-s2-crew-3.mp3":
    "[warm] Getting caught isn't the test. Easy money for a job nobody explains is the reward lever.",
  "/audio/wren/m18-ext-s2-crew-4.mp3":
    "[warm] A missing photo proves nothing on its own. The levers in the words give it away.",
  "/audio/wren/m18-ext-s2-coins-no.mp3":
    "[warm] Not quite. Forget who it says it is. Check it for the red flags of a bad offer.",
  "/audio/wren/m18-ext-s2-coins-1.mp3":
    "[warm] They can email. Who it says it is doesn't settle it. What it asks for does.",
  "/audio/wren/m18-ext-s2-coins-2.mp3":
    "[warm] The number isn't the point. Trading coins for a login is.",
  "/audio/wren/m18-ext-s2-coins-3.mp3":
    "[warm] They can. The coins aren't the problem. The trade is.",
  "/audio/wren/m18-ext-s2-coins-4.mp3":
    "[warm] Right. Coins for access, with a clock on it. Two red flags, whoever says they sent it.",
  "/audio/wren/m18-ext-s2-solved.mp3":
    "[warm] Three offers, three calls. The club passed in daylight, with names and a parent in. The crew pulled three levers. The coins email traded for access against the clock. Say no, and tell an adult.",

  // Stage 3, the small ask (response): every piece of feedback, then the closing line
  "/audio/wren/m18-ext-s3-small-1.mp3":
    "[warm] The stranger has a school login now, and a hold over Omar. The small ask is the hook for the big one. That one login is the whole point. Try this step again.",
  "/audio/wren/m18-ext-s3-small-2.mp3":
    "[warm] The ask goes nowhere. There's nothing to build the next one on. Right. The whole play falls apart at the first no.",
  "/audio/wren/m18-ext-s3-small-3.mp3":
    "[warm] Now they're talking about the job, and the stranger hears a maybe. There's nothing to decide. A rule-breaking ask is a no, whatever comes after it. Try this step again.",
  "/audio/wren/m18-ext-s3-small-4.mp3":
    "[warm] Now they're agreeing terms, and Omar is part of the deal. Bargaining is still saying yes. Refuse the ask instead. Try this step again.",
  "/audio/wren/m18-ext-s3-trapped-1.mp3":
    "[warm] He sees the lie for what it is. The way out is still open. Right. It's never too late to stop, and saying no never gets him in trouble.",
  "/audio/wren/m18-ext-s3-trapped-2.mp3":
    "[warm] The secret grows, and the stranger keeps his hold. That's the trap talking. Nobody is ever in too deep to stop. Try this step again.",
  "/audio/wren/m18-ext-s3-trapped-3.mp3":
    "[warm] The messages are gone, and so is the proof an adult would need. Deleting throws the evidence away. Keep it, and tell someone. Try this step again.",
  "/audio/wren/m18-ext-s3-trapped-4.mp3":
    "[warm] He's alone with the stranger, which is just what the stranger wants. Secrecy is the lever. A trusted adult breaks it. Try this step again.",
  "/audio/wren/m18-ext-s3-exit-1.mp3":
    "[warm] The stranger gets one more reply, and one more chance to pull a lever. Every reply keeps the chat alive. Stop replying. Try this step again.",
  "/audio/wren/m18-ext-s3-exit-2.mp3":
    "[warm] The week goes by, and the messages keep coming. Waiting leaves him alone with it. The exit is today. Try this step again.",
  "/audio/wren/m18-ext-s3-exit-3.mp3":
    "[warm] The chat spreads, and the stranger knows he's been rumbled. Shaming isn't the move, and posting spreads it. Hand it to an adult, quietly. Try this step again.",
  "/audio/wren/m18-ext-s3-exit-4.mp3":
    "[warm] His dad sees the messages that evening. He isn't alone with it any more. Right. Stop, keep the evidence, and bring in a trusted adult. That's the exit, and it's always open.",
  "/audio/wren/m18-ext-s3-report-1.mp3":
    "[warm] The stranger gets a reply, and a second account to work on. Never answer back. Report it, and let the app deal with it. Try this step again.",
  "/audio/wren/m18-ext-s3-report-2.mp3":
    "[warm] Now Omar is the one getting in without permission. That's the black hat path, whoever it's aimed at. Report it, and let the platform act. Try this step again.",
  "/audio/wren/m18-ext-s3-report-3.mp3":
    "[warm] The account goes to the people who can shut it down, and the chat goes quiet. Right. The report protects the next kid he messages, and the block keeps him out.",
  "/audio/wren/m18-ext-s3-report-4.mp3":
    "[warm] The stranger moves on to the next kid in the club. It isn't over for the next kid he messages. Report it. Try this step again.",
  "/audio/wren/m18-ext-s3-solved.mp3":
    "[warm] Line held. The small ask refused, the trap seen through, the exit taken with his dad, and the account reported and blocked. The recruiter got nothing, Agent.",

  // The agent debrief: each question, then the reason for every option
  "/audio/wren/m18-ext-q1.mp3":
    "[warm] The Year 9 at the cafe broke nothing at all. So why was he still a grey hat?",
  "/audio/wren/m18-ext-q1-1.mp3":
    "[warm] It is. And it belongs to the owner, who never said yes. Have another go.",
  "/audio/wren/m18-ext-q1-2.mp3":
    "[warm] Right. Permission decides, not the outcome. Without it, the same test is against the rules.",
  "/audio/wren/m18-ext-q1-3.mp3":
    "[warm] Breaking things is the opposite of a white hat. White hats ask first. Have another go.",
  "/audio/wren/m18-ext-q1-4.mp3":
    "[warm] Getting caught isn't it. He's grey because nobody said yes. Have another go.",

  "/audio/wren/m18-ext-q2.mp3":
    "[warm] Why did Omar tell the librarian quietly, instead of posting the flaw so it got fixed faster?",
  "/audio/wren/m18-ext-q2-1.mp3":
    "[warm] Maybe, but that's not why. Think about who else would read it. Have another go.",
  "/audio/wren/m18-ext-q2-2.mp3":
    "[warm] They might not fix it themselves. But they can get it to the person who can. Have another go.",
  "/audio/wren/m18-ext-q2-3.mp3":
    "[warm] Right. A posted flaw is a map for crooks, before it's fixed. Quiet reporting protects the pupils whose loans were showing.",
  "/audio/wren/m18-ext-q2-4.mp3":
    "[warm] Serious or not, posting it isn't the move. Report it privately, every time. Have another go.",

  "/audio/wren/m18-ext-q3.mp3":
    "[warm] The code club poster and the crew message both offered Omar something. What made one of them honest?",
  "/audio/wren/m18-ext-q3-1.mp3":
    "[warm] Right. An honest offer is fine in daylight. It says who it is, and it wants an adult to know.",
  "/audio/wren/m18-ext-q3-2.mp3":
    "[warm] Paper can lie too. It's the names and the parent that count. Have another go.",
  "/audio/wren/m18-ext-q3-3.mp3":
    "[warm] Where it's pinned isn't it. It's who it lets in on it. Have another go.",
  "/audio/wren/m18-ext-q3-4.mp3":
    "[warm] Leaving money out helps, but it isn't the test. Secrecy, pressure and paying for access are. Have another go.",

  "/audio/wren/m18-ext-q4.mp3":
    "[warm] Why does refusing the small ask stop the recruiter's whole play?",
  "/audio/wren/m18-ext-q4-1.mp3":
    "[warm] Not always. But with no first step, there's nothing to trap him with. Have another go.",
  "/audio/wren/m18-ext-q4-2.mp3":
    "[warm] The bigger asks are worse. The small one matters because it's the first. Have another go.",
  "/audio/wren/m18-ext-q4-3.mp3":
    "[warm] Proving anything to him isn't the point. Refusing is. Have another go.",
  "/audio/wren/m18-ext-q4-4.mp3":
    "[warm] Right. Small ask, bigger ask, trapped. Refuse the first step, and the staircase goes nowhere.",

  "/audio/wren/m18-ext-q5.mp3":
    "[warm] The stranger said Omar was in too deep to stop. Why was that a lie?",
  "/audio/wren/m18-ext-q5-1.mp3":
    "[warm] True, but even if he had, it would still be a lie. Anyone can stop, at any point. Have another go.",
  "/audio/wren/m18-ext-q5-2.mp3":
    "[warm] Right. The exit is always open, and saying no never gets him in trouble.",
  "/audio/wren/m18-ext-q5-3.mp3":
    "[warm] He hadn't been, not yet. The exit was open anyway, and it always is. Have another go.",
  "/audio/wren/m18-ext-q5-4.mp3":
    "[warm] Allowed or not, threats happen. The answer is the same. Stop, and tell an adult. Have another go.",
};
