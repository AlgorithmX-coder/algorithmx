/**
 * WREN's spoken scripts for the Case 08 extension ("Too Perfect"),
 * separate from the on-screen text in app/explorers/extensions/case08.ts.
 * Same standard as mission01ext.mjs: one [tag] at the start by role, complete
 * sentences, and the SAME words as the screen. Every piece of answer feedback
 * and each debrief question is spoken too; those lines are built from the
 * content by app/explorers/extensions/voice.ts, and content.test.ts checks
 * every one here word for word, and that its clip is recorded.
 *
 * Record: node --env-file=.env.local scripts/generate-explorers-wren-mission.mjs 08ext --takes 1 --no-retake
 * (add --only <clip> or --skip <clip,clip> to leave signed-off clips alone)
 */
export const mission08extVoiceScripts = {
  "/audio/wren/m08-ext-briefing.mp3":
    "[warm] Welcome back, Agent. You closed Catfish, but GHOSTWRITER is writing again. This time it's a pen pal called Mara, and she's perfect for Tilly. A little too perfect. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",
  "/audio/wren/m08-ext-s1.mp3":
    "[warm] A new pen pal has been messaging Tilly. Her writing is perfect, so the old typo rule is no use here. Tap every quiet whisper that something isn't right. Leave the ordinary lines alone.",
  "/audio/wren/m08-ext-s2.mp3":
    "[warm] Tilly has noticed nine things about Mara. Sort each one. Does it prove nothing, is it a whisper worth checking, or was it checked at the source?",
  "/audio/wren/m08-ext-s3.mp3":
    "[warm] Last stage, Agent. Two weeks in, Mara has made her ask. Tilly has forwarded it to you, and she's tempted. Help her hold the line, one step at a time.",
  "/audio/wren/m08-ext-debrief.mp3":
    "[proud] That's the ghost written out, Agent. You read the whispers, sorted clue from proof, and helped Tilly trust the check over the writing. GHOSTWRITER can write a person, but never be one. Extension done.",

  // Stage 1, read the whispers (spot): every piece of feedback, then the closing line
  "/audio/wren/m08-ext-s1-fanpage.mp3":
    "[warm] Ordinary. Plenty of real friendships start with a comment on a fan page. On its own, it says nothing.",
  "/audio/wren/m08-ext-s1-talent.mp3":
    "[warm] The flattery flood. Huge compliments before she knows Tilly at all. Real people warm up slower.",
  "/audio/wren/m08-ext-s1-school.mp3":
    "[warm] Knows facts, not her. Tilly never said she goes to Fernbrook. Facts with no friendship behind them mean research.",
  "/audio/wren/m08-ext-s1-keeper.mp3":
    "[warm] An ordinary thing to say to a fellow fan. It proves nothing either way.",
  "/audio/wren/m08-ext-s1-bestie.mp3":
    "[warm] Best friends too fast. On day one, that's a script. Real warmth takes time.",
  "/audio/wren/m08-ext-s1-first-done.mp3":
    "[warm] Three whispers in one perfect message: the flattery flood, facts without a friendship, and best friends on day one. Now for her first week.",
  "/audio/wren/m08-ext-s1-twins.mp3":
    "[warm] The perfect mirror. Everything Tilly loves, she loves too, straight away. A mirror only ever shows you yourself.",
  "/audio/wren/m08-ext-s1-episode.mp3":
    "[warm] An ordinary question between fans. It proves nothing either way.",
  "/audio/wren/m08-ext-s1-mum.mp3":
    "[warm] Secrecy. Keeping adults out quietly unplugs the people who would spot this.",
  "/audio/wren/m08-ext-s1-data.mp3":
    "[warm] A crisis. A problem only Tilly can fix is how the script sets up the ask.",
  "/audio/wren/m08-ext-s1-night.mp3":
    "[warm] Just saying goodnight. There's nothing in it either way.",
  "/audio/wren/m08-ext-s1-solved.mp3":
    "[warm] Six whispers under perfect writing. The flattery flood, facts without a friendship, best friends on day one, the perfect mirror, a push for secrecy and a crisis. Whispers aren't proof, but they're a reason to check the writer.",

  // Stage 2, clue or proof (sort): every piece of feedback, then the closing line
  "/audio/wren/m08-ext-s2-spelling.mp3":
    "[warm] Perfect spelling proves nothing now. A machine writes perfectly, for free.",
  "/audio/wren/m08-ext-s2-spelling-hint.mp3":
    "[warm] Look again. Could a machine do this every time, for free?",
  "/audio/wren/m08-ext-s2-mirror.mp3":
    "[warm] The perfect mirror. It's a clue worth checking, but on its own it isn't proof.",
  "/audio/wren/m08-ext-s2-mirror-hint.mp3":
    "[warm] Look again. Real friends can share a lot. Is this proof, or a clue?",
  "/audio/wren/m08-ext-s2-claim.mp3":
    "[warm] It's only a claim. Anyone can type the name of a school.",
  "/audio/wren/m08-ext-s2-claim-hint.mp3":
    "[warm] Look again. Has anyone checked this, or is it just something she typed?",
  "/audio/wren/m08-ext-s2-cousin.mp3":
    "[warm] Checked in the real world, by a real person at the real school. That's proof the chat can't fake.",
  "/audio/wren/m08-ext-s2-cousin-hint.mp3":
    "[warm] Look again. Did this come from the chat, or from somewhere real?",
  "/audio/wren/m08-ext-s2-fast.mp3":
    "[warm] Real feelings take time to type. A long reply in four seconds looks like a script. A whisper, not proof.",
  "/audio/wren/m08-ext-s2-fast-hint.mp3":
    "[warm] Look again. Speed is odd, but does it prove anything on its own?",
  "/audio/wren/m08-ext-s2-quiz.mp3":
    "[warm] A machine answers anything, smoothly and instantly. A quiz only tests the made-up story.",
  "/audio/wren/m08-ext-s2-quiz-hint.mp3":
    "[warm] Look again. Who wrote the answers, and could they make them up?",
  "/audio/wren/m08-ext-s2-dayone.mp3":
    "[warm] Best friends too fast. It's a clue that something is scripted, but it can't prove it.",
  "/audio/wren/m08-ext-s2-dayone-hint.mp3":
    "[warm] Look again. Odd, yes. But does it prove who is typing?",
  "/audio/wren/m08-ext-s2-mumcheck.mp3":
    "[warm] A real adult checked the real profile, and no real life shows up anywhere. That's the source, checked.",
  "/audio/wren/m08-ext-s2-mumcheck-hint.mp3":
    "[warm] Look again. Who checked this, and where?",
  "/audio/wren/m08-ext-s2-bot.mp3":
    "[warm] A fake just says no. Asking the writer can never check the writer.",
  "/audio/wren/m08-ext-s2-bot-hint.mp3":
    "[warm] Look again. Would a fake ever answer yes?",
  "/audio/wren/m08-ext-s2-solved.mp3":
    "[warm] Nine things, three piles. Four proved nothing, three were whispers worth checking, and only two were real proof, both checked away from the chat. Check the writer, not the writing.",

  // Stage 3, hold the line (response): every piece of feedback, then the closing line
  "/audio/wren/m08-ext-s3-no-1.mp3":
    "[warm] The first code proves the script works. The next ask is bigger. Small is the point. There's no just once in a script. Try this step again.",
  "/audio/wren/m08-ext-s3-no-2.mp3":
    "[warm] Tilly writes: sorry, I can't do that. No anger, no long reason, and no code. Right. Kind and clear. A short no gives the script nothing to work with.",
  "/audio/wren/m08-ext-s3-no-3.mp3":
    "[warm] Mara has a sad answer ready, and asks again. Every question keeps the favour talk going. Say no, and stop there. Try this step again.",
  "/audio/wren/m08-ext-s3-no-4.mp3":
    "[warm] Half is still a yes. The script has what it wanted. Any code is a yes. Hold the line with a kind, clear no. Try this step again.",
  "/audio/wren/m08-ext-s3-guilt-1.mp3":
    "[warm] Tilly feels awful, and nearly says yes after all. Real hurt takes time to type. This came back in three seconds. Try this step again.",
  "/audio/wren/m08-ext-s3-guilt-2.mp3":
    "[warm] There's no mistake. Every word was aimed at Tilly's guilt. The words were chosen with care. Look at the feeling they push. Try this step again.",
  "/audio/wren/m08-ext-s3-guilt-3.mp3":
    "[warm] Tilly spots it. It's payback, the lever from SIREN's board, sent in three seconds. Right. The levers never change. Only the writer did.",
  "/audio/wren/m08-ext-s3-guilt-4.mp3":
    "[warm] Tilly nearly believes it, because it sounds so human. Sounding human proves nothing now. Machines write feelings perfectly. Try this step again.",
  "/audio/wren/m08-ext-s3-settle-1.mp3":
    "[warm] Tilly looks again. Sam found nobody at Brindle Park with that name, and her mum found no real life anywhere. The writer isn't real. Right. A machine can write a person. It can't be one.",
  "/audio/wren/m08-ext-s3-settle-2.mp3":
    "[warm] Warm writing is exactly what the machine is good at. Style takes seconds to fake. Check the writer, not the writing. Try this step again.",
  "/audio/wren/m08-ext-s3-settle-3.mp3":
    "[warm] Every answer comes back smooth and right, again. Machines answer anything. A quiz only tests the made-up story. Try this step again.",
  "/audio/wren/m08-ext-s3-settle-4.mp3":
    "[warm] Mara promises, instantly and perfectly. A fake will promise anything. Asking the writer can't check the writer. Try this step again.",
  "/audio/wren/m08-ext-s3-private-1.mp3":
    "[warm] Cosy is how it's dressed up. What it really does is take people out of the picture. Look at who it leaves out, not how it feels. Try this step again.",
  "/audio/wren/m08-ext-s3-private-2.mp3":
    "[warm] Tilly sees it now. A private app means no friends and no adults watching. Right. Getting Tilly alone means nobody spots the next ask.",
  "/audio/wren/m08-ext-s3-private-3.mp3":
    "[warm] If that were all, she wouldn't need it to be just the two of them. The point is fewer people watching, not a better app. Try this step again.",
  "/audio/wren/m08-ext-s3-private-4.mp3":
    "[warm] Safer for Mara, not for Tilly. Nobody else reading is exactly the danger. Try this step again.",
  "/audio/wren/m08-ext-s3-report-1.mp3":
    "[warm] The account vanishes overnight, and comes back tomorrow with a new name. The evidence is gone. Accusing ends the evidence trail. Exit quietly, and report properly. Try this step again.",
  "/audio/wren/m08-ext-s3-report-2.mp3":
    "[warm] Mara's gone for Tilly, but she's still chatting to other students. Blocking alone protects Tilly, but nobody else. Report it, with an adult. Try this step again.",
  "/audio/wren/m08-ext-s3-report-3.mp3":
    "[warm] Every kind reply powers the next ask. Kindness deserves a real person. There isn't one here. Try this step again.",
  "/audio/wren/m08-ext-s3-report-4.mp3":
    "[warm] Tilly and her mum report the account. It was running the same script on other students, and the report stops it. Right. An adult, and a proper report. That unplugs every chat the script was running.",
  "/audio/wren/m08-ext-s3-solved.mp3":
    "[warm] Tilly held the line. She said a kind, clear no and saw the guilt for what it was. She trusted the real check over the writing, skipped the private app and reported it with her mum. The pen pal never existed. Tilly's checks did.",

  // The agent debrief: each question, then the reason for every option
  "/audio/wren/m08-ext-q1.mp3":
    "[warm] Every message Mara sent was spelt perfectly. Why did that prove nothing?",
  "/audio/wren/m08-ext-q1-1.mp3":
    "[warm] Right. The old typo rule is out of date. Perfect spelling takes a machine no effort at all.",
  "/audio/wren/m08-ext-q1-2.mp3":
    "[warm] Plenty of honest people spell well too. Spelling just doesn't tell you anything now. Have another go.",
  "/audio/wren/m08-ext-q1-3.mp3":
    "[warm] It matters, but it can't tell you who's typing. Have another go.",
  "/audio/wren/m08-ext-q1-4.mp3":
    "[warm] Maybe, but that isn't the point. Perfect writing proves nothing either way. Have another go.",

  "/audio/wren/m08-ext-q2.mp3":
    "[warm] The perfect mirror and the four-second reply were both whispers. Why weren't they proof?",
  "/audio/wren/m08-ext-q2-1.mp3":
    "[warm] They're often right. They just can't settle it on their own. Have another go.",
  "/audio/wren/m08-ext-q2-2.mp3":
    "[warm] Real friends can be quick. That's why speed alone can't prove anything. Have another go.",
  "/audio/wren/m08-ext-q2-3.mp3":
    "[warm] Right. Today's clue is tomorrow's fixed bug. Treat a whisper as a reason to check, then check the source.",
  "/audio/wren/m08-ext-q2-4.mp3":
    "[warm] Asking the writer can't check the writer. The check has to happen somewhere real. Have another go.",

  "/audio/wren/m08-ext-q3.mp3":
    "[warm] Tilly's quiz about Brindle Park got perfect answers. Why didn't that help?",
  "/audio/wren/m08-ext-q3-1.mp3":
    "[warm] Harder questions would get smooth answers too. Have another go.",
  "/audio/wren/m08-ext-q3-2.mp3":
    "[warm] The school is real. Whether Mara is there is the question, and a quiz can't answer it. Have another go.",
  "/audio/wren/m08-ext-q3-3.mp3":
    "[warm] Any quiz gets smooth answers. The chat can't check itself. Have another go.",
  "/audio/wren/m08-ext-q3-4.mp3":
    "[warm] Right. A quiz only tests the made-up story. A real check happens away from the chat.",

  "/audio/wren/m08-ext-q4.mp3":
    "[warm] Why was moving to a private app, just the two of them, a warning sign?",
  "/audio/wren/m08-ext-q4-1.mp3":
    "[warm] Rules aren't the point. Who can see the chat is. Have another go.",
  "/audio/wren/m08-ext-q4-2.mp3":
    "[warm] Right. No friends and no adults watching means nobody spots the next ask.",
  "/audio/wren/m08-ext-q4-3.mp3":
    "[warm] Plenty don't. The danger is the people it leaves out. Have another go.",
  "/audio/wren/m08-ext-q4-4.mp3":
    "[warm] The opposite. It means she's settling in for more. Have another go.",

  "/audio/wren/m08-ext-q5.mp3":
    "[warm] Why was telling her mum and reporting better than telling Mara she was a bot?",
  "/audio/wren/m08-ext-q5-1.mp3":
    "[warm] Right. The account vanishes and comes back with a new name. A quiet exit and a proper report stop the script for everyone.",
  "/audio/wren/m08-ext-q5-2.mp3":
    "[warm] Mara's feelings were never real. The problem is what an accusation throws away. Have another go.",
  "/audio/wren/m08-ext-q5-3.mp3":
    "[warm] They can read them fine, and the account just disappears. Have another go.",
  "/audio/wren/m08-ext-q5-4.mp3":
    "[warm] Nobody is in trouble here. Reporting matters because it stops the script. Have another go.",
};
