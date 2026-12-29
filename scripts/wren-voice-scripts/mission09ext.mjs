/**
 * WREN's spoken scripts for the Case 09 extension ("Strings Attached"),
 * separate from the on-screen text in app/explorers/extensions/case09.ts.
 * Same standard as mission01ext.mjs: one [tag] at the start by role, complete
 * sentences, and the SAME words as the screen. Every piece of answer feedback
 * and each debrief question is spoken too; those lines are built from the
 * content by app/explorers/extensions/voice.ts, and content.test.ts checks
 * every one here word for word, and that its clip is recorded.
 *
 * Record: node --env-file=.env.local scripts/generate-explorers-wren-mission.mjs 09ext --takes 1 --no-retake
 * (add --only <clip> or --skip <clip,clip> to leave signed-off clips alone)
 */
export const mission09extVoiceScripts = {
  "/audio/wren/m09-ext-briefing.mp3":
    "[warm] Welcome back, Agent. You closed The Long Con, but SIREN is farming again. This time it's a very generous account on Ruby's game server, and the gifts keep coming. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",
  "/audio/wren/m09-ext-s1.mp3":
    "[warm] Here's what Ruby and her friends have noticed about a very generous account. Some clues prove it's a business. Some don't, on their own. Make each call, then pick the reason why.",
  "/audio/wren/m09-ext-s2.mp3":
    "[warm] Now trace the farm. Here are nine messages from Ruby's month on the server. Sort each one. Is it a deposit, the collection, or just an ordinary message?",
  "/audio/wren/m09-ext-s3.mp3":
    "[warm] Last stage, Agent. The account has called in the debt, and Ruby has forwarded its message to you. She feels stuck. Help her walk out clean, one step at a time.",
  "/audio/wren/m09-ext-debrief.mp3":
    "[proud] Long con, cut short, Agent. You proved the business, traced the farm, and coached Ruby out clean. Nobody owes a con anything. Extension done.",

  // Stage 1, proof of a business (verdict): every piece of feedback, then the closing line
  "/audio/wren/m09-ext-s1-yes.mp3":
    "[warm] Right. Now, why?",
  "/audio/wren/m09-ext-s1-twice-no.mp3":
    "[warm] Not quite. Put the two messages side by side. What does it mean when they match?",
  "/audio/wren/m09-ext-s1-twice-1.mp3":
    "[warm] Speed isn't the clue here. The words are.",
  "/audio/wren/m09-ext-s1-twice-2.mp3":
    "[warm] Nobody copied anything. Both messages came straight from the account.",
  "/audio/wren/m09-ext-s1-twice-3.mp3":
    "[warm] Right. An only one can't come in pairs. The same line, sent to two people, is a script.",
  "/audio/wren/m09-ext-s1-twice-4.mp3":
    "[warm] They say it all the time. What gives it away is who else got the same line.",
  "/audio/wren/m09-ext-s1-skin-no.mp3":
    "[warm] Not quite. Kindness can be real. Could a real friend have sent this too?",
  "/audio/wren/m09-ext-s1-skin-1.mp3":
    "[warm] Right. One gift can't prove a script. Treat it as a deposit to watch, and keep watching.",
  "/audio/wren/m09-ext-s1-skin-2.mp3":
    "[warm] Not always. Real friends give gifts too. One gift is a reason to watch, not proof.",
  "/audio/wren/m09-ext-s1-skin-3.mp3":
    "[warm] Saying no reason proves nothing either way. It's just words.",
  "/audio/wren/m09-ext-s1-skin-4.mp3":
    "[warm] They matter to a long con. A gift is a deposit, made now to collect later.",
  "/audio/wren/m09-ext-s1-dropped-no.mp3":
    "[warm] Not quite. Look at what Josh did just before it went quiet, and who it kept talking to.",
  "/audio/wren/m09-ext-s1-dropped-1.mp3":
    "[warm] The question was polite. It was dropped because it was a question.",
  "/audio/wren/m09-ext-s1-dropped-2.mp3":
    "[warm] It was online all evening, still chatting to Ruby. Only Josh was dropped.",
  "/audio/wren/m09-ext-s1-dropped-3.mp3":
    "[warm] Real friends answer questions. Only a business drops a target who asks one.",
  "/audio/wren/m09-ext-s1-dropped-4.mp3":
    "[warm] Right. Questions slow a con down. It drops the curious ones and works on the rest.",
  "/audio/wren/m09-ext-s1-claim-no.mp3":
    "[warm] Not quite. Has anyone checked any of this, or did the account just type it?",
  "/audio/wren/m09-ext-s1-claim-1.mp3":
    "[warm] Anyone can type an age. It's a claim, not proof.",
  "/audio/wren/m09-ext-s1-claim-2.mp3":
    "[warm] Right. Anyone can type an age and a school. A claim proves nothing either way.",
  "/audio/wren/m09-ext-s1-claim-3.mp3":
    "[warm] Naming a nearby school is easy research. It proves nothing about who's typing.",
  "/audio/wren/m09-ext-s1-claim-4.mp3":
    "[warm] They put whatever helps. An age is just a claim.",
  "/audio/wren/m09-ext-s1-solved.mp3":
    "[warm] Four clues, two calls each way. The copied line and the dropped question prove a business. The gift and the claim can't, on their own. Ruby was never the special one. She was one of many, and that's good news.",

  // Stage 2, trace the farm (sort): every piece of feedback, then the closing line
  "/audio/wren/m09-ext-s2-rareskin.mp3":
    "[warm] A gift out of nowhere. That's the opening deposit, and it plants a tiny feeling: I owe them.",
  "/audio/wren/m09-ext-s2-rareskin-hint.mp3":
    "[warm] Look again. Is this giving, or taking?",
  "/audio/wren/m09-ext-s2-contest.mp3":
    "[warm] Just a notice, sent to the whole server. It has nothing to do with the farm.",
  "/audio/wren/m09-ext-s2-contest-hint.mp3":
    "[warm] Look again. Who sent it, and does it give or take anything?",
  "/audio/wren/m09-ext-s2-seven.mp3":
    "[warm] Closeness on a schedule. Every evening, right on time, building the feeling that someone always cares.",
  "/audio/wren/m09-ext-s2-seven-hint.mp3":
    "[warm] Look again. A kind question, at the same time every night. What is it building?",
  "/audio/wren/m09-ext-s2-buildoff.mp3":
    "[warm] A real friend from school, making plans. An ordinary message.",
  "/audio/wren/m09-ext-s2-buildoff-hint.mp3":
    "[warm] Look again. Who is this from?",
  "/audio/wren/m09-ext-s2-coins.mp3":
    "[warm] It starts like an ask, but it's a trust deposit. It gives, and the owing feeling grows.",
  "/audio/wren/m09-ext-s2-coins-hint.mp3":
    "[warm] Look again. It starts like an ask. Who ends up with the coins?",
  "/audio/wren/m09-ext-s2-login.mp3":
    "[warm] The turn. The gift comes back as a debt. That's the collection.",
  "/audio/wren/m09-ext-s2-login-hint.mp3":
    "[warm] Look again. Something is being asked for this time. What?",
  "/audio/wren/m09-ext-s2-pet.mp3":
    "[warm] Dressed as a gift, but it's taking. A code is a key to Ruby's account. That's a collection.",
  "/audio/wren/m09-ext-s2-pet-hint.mp3":
    "[warm] Look again. What would Ruby have to hand over?",
  "/audio/wren/m09-ext-s2-summary.mp3":
    "[warm] An ordinary notice from the game itself. It gives nothing and asks for nothing.",
  "/audio/wren/m09-ext-s2-summary-hint.mp3":
    "[warm] Look again. Does this ask for anything, or give anything?",
  "/audio/wren/m09-ext-s2-owe.mp3":
    "[warm] The owing feeling, called in out loud. Ruby never signed for a loan, but the farm wants paying back.",
  "/audio/wren/m09-ext-s2-owe-hint.mp3":
    "[warm] Look again. Is this giving, or calling something in?",
  "/audio/wren/m09-ext-s2-solved.mp3":
    "[warm] Nine messages, three piles. Three deposits, three ordinary messages and three collections. Weeks of giving, then the asks. The gifts were never really gifts.",

  // Stage 3, the clean exit (response): every piece of feedback, then the closing line
  "/audio/wren/m09-ext-s3-owe-1.mp3":
    "[warm] One favour proves the hook is set. The next ask comes bigger. Gifts were bait, not a loan. She agreed to nothing. Try this step again.",
  "/audio/wren/m09-ext-s3-owe-2.mp3":
    "[warm] She sees it now. Every gift was a deposit the account planned to collect. Right. You owe a con nothing. She never agreed to any deal.",
  "/audio/wren/m09-ext-s3-owe-3.mp3":
    "[warm] Keeping the skins or not changes nothing. The account still wants the login. The gifts were never the point. The login was. Try this step again.",
  "/audio/wren/m09-ext-s3-owe-4.mp3":
    "[warm] There's no handing them back to a con. It wants the login, not the skins. Giving gifts back treats it like a fair deal. It never was one. Try this step again.",
  "/audio/wren/m09-ext-s3-sunk-1.mp3":
    "[warm] Loyalty is for real friends. This account was running the same script on everyone. A business has no loyalty to Ruby. Don't give it hers. Try this step again.",
  "/audio/wren/m09-ext-s3-sunk-2.mp3":
    "[warm] Another week means another ask. The count only stops when she stops. The time already spent is the trap talking, not a reason. Try this step again.",
  "/audio/wren/m09-ext-s3-sunk-3.mp3":
    "[warm] It likes her login. It dropped Josh the minute he asked a question. A business keeps whoever is useful, and nobody else. Try this step again.",
  "/audio/wren/m09-ext-s3-sunk-4.mp3":
    "[warm] She names it. The wasted month is the con's pull, not a reason to stay. Right. Steps you already took are never a reason to take one more.",
  "/audio/wren/m09-ext-s3-leave-1.mp3":
    "[warm] She stops replying and keeps every message as evidence. Then she goes to find her dad. Right. You can leave a con at any point. Quietly, with the evidence, and with an adult.",
  "/audio/wren/m09-ext-s3-leave-2.mp3":
    "[warm] The account answers every reason with a new one. Explaining keeps the chat going. A con never accepts a reason. Stopping is the exit. Try this step again.",
  "/audio/wren/m09-ext-s3-leave-3.mp3":
    "[warm] There's no leaving after that. The account is in, and it wants more. Never obey. One favour sets the hook deeper. Try this step again.",
  "/audio/wren/m09-ext-s3-leave-4.mp3":
    "[warm] The chats, and the evidence, are gone. The account moves on to someone else. Keep the evidence. An adult and a report end it properly. Try this step again.",
  "/audio/wren/m09-ext-s3-threat-1.mp3":
    "[warm] It never stays quiet. Giving in shows the threat works, so the asks grow. Never pay, never obey. Tell an adult instead. Try this step again.",
  "/audio/wren/m09-ext-s3-threat-2.mp3":
    "[warm] Begging tells the account the threat landed. It pushes harder. Don't answer a threat. Take it to an adult. Try this step again.",
  "/audio/wren/m09-ext-s3-threat-3.mp3":
    "[warm] She shows her dad the threat as well. He tells her she isn't in trouble at all. Right. Never pay, never obey, tell an adult. You are not in trouble.",
  "/audio/wren/m09-ext-s3-threat-4.mp3":
    "[warm] Waiting alone with a threat is the worst place to be. It wants her scared and quiet. Tell an adult right away, not later. Try this step again.",
  "/audio/wren/m09-ext-s3-report-1.mp3":
    "[warm] The account deletes, renames and is back by Friday. And Ruby's private chats are now public. Exits are quiet. Reports are loud, and they go to the platform. Try this step again.",
  "/audio/wren/m09-ext-s3-report-2.mp3":
    "[warm] They use PixelPlay's report button, with the chats as evidence. The platform can stop it reaching anyone else. Right. A proper report, with the evidence, protects the next player too.",
  "/audio/wren/m09-ext-s3-report-3.mp3":
    "[warm] That keeps Ruby safe, but the account carries on with everyone else on the server. Blocking protects one player. A report protects the rest. Try this step again.",
  "/audio/wren/m09-ext-s3-report-4.mp3":
    "[warm] Anger gives the account a reply to work with, and the chat keeps going. No last word. Stop replying, and report it. Try this step again.",
  "/audio/wren/m09-ext-s3-solved.mp3":
    "[warm] A clean exit. Ruby owed nothing, named the sunk-cost trap, and kept the evidence. She never obeyed the threat, showed her dad, and they reported it together. None of it was ever her fault.",

  // The agent debrief: each question, then the reason for every option
  "/audio/wren/m09-ext-q1.mp3":
    "[warm] The account sent the same lines to lots of people. Why did knowing that help Ruby?",
  "/audio/wren/m09-ext-q1-1.mp3":
    "[warm] Not harmless. It still wanted her login. Knowing helps her see the trick. Have another go.",
  "/audio/wren/m09-ext-q1-2.mp3":
    "[warm] Knowing helps, but she still had to exit and tell an adult. Have another go.",
  "/audio/wren/m09-ext-q1-3.mp3":
    "[warm] Right. She was one of many, not a chosen friend. Seeing that breaks the spell.",
  "/audio/wren/m09-ext-q1-4.mp3":
    "[warm] They were targets too, not helpers. That's how a business works. Have another go.",

  "/audio/wren/m09-ext-q2.mp3":
    "[warm] The account gave Ruby gifts for weeks before asking for anything. Why?",
  "/audio/wren/m09-ext-q2-1.mp3":
    "[warm] Right. The gifts were deposits. The login ask was the collection.",
  "/audio/wren/m09-ext-q2-2.mp3":
    "[warm] Spares or not, nothing in a long con is free. Have another go.",
  "/audio/wren/m09-ext-q2-3.mp3":
    "[warm] It wanted to be owed first. Friendship was the costume. Have another go.",
  "/audio/wren/m09-ext-q2-4.mp3":
    "[warm] Real servers don't come back for a favour later. This account did. Have another go.",

  "/audio/wren/m09-ext-q3.mp3":
    "[warm] Leaving felt like wasting a month, so Ruby nearly stayed. What should she remember?",
  "/audio/wren/m09-ext-q3-1.mp3":
    "[warm] That's the trap talking. The month is gone either way. Have another go.",
  "/audio/wren/m09-ext-q3-2.mp3":
    "[warm] Not with a con. Finishing it means handing over the login. Have another go.",
  "/audio/wren/m09-ext-q3-3.mp3":
    "[warm] A favour proves the hook is set. The asks only grow. Have another go.",
  "/audio/wren/m09-ext-q3-4.mp3":
    "[warm] Right. A wasted month isn't saved by wasting more. The exit is open at any point.",

  "/audio/wren/m09-ext-q4.mp3":
    "[warm] When someone threatens to share something unless you obey, why is giving in a mistake?",
  "/audio/wren/m09-ext-q4-1.mp3":
    "[warm] Manners aren't the point. Giving in makes the threats grow. Have another go.",
  "/audio/wren/m09-ext-q4-2.mp3":
    "[warm] Right. The asks only grow. Tell an adult right away. You are not in trouble.",
  "/audio/wren/m09-ext-q4-3.mp3":
    "[warm] You can't know that. Tell an adult, either way. Have another go.",
  "/audio/wren/m09-ext-q4-4.mp3":
    "[warm] Nobody is cross with you. You are not in trouble, and an adult helps you end it. Have another go.",

  "/audio/wren/m09-ext-q5.mp3":
    "[warm] Taking the gifts made Ruby feel silly. Why was none of it her fault?",
  "/audio/wren/m09-ext-q5-1.mp3":
    "[warm] Rules weren't the issue. The con is built to fool people who know the rules too. Have another go.",
  "/audio/wren/m09-ext-q5-2.mp3":
    "[warm] Others being fooled doesn't decide whose fault it is. The con planned it. Have another go.",
  "/audio/wren/m09-ext-q5-3.mp3":
    "[warm] Right. It was built to work on anyone. The con is always the con's fault.",
  "/audio/wren/m09-ext-q5-4.mp3":
    "[warm] A gift can be a deposit, so it's worth watching. But the fault is the con's, not hers. Have another go.",
};
