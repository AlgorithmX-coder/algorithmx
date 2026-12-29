/**
 * WREN's spoken scripts for the Case 06 extension ("Sweet Talk"),
 * separate from the on-screen text in app/explorers/extensions/case06.ts.
 * Same standard as mission01ext.mjs: one [tag] at the start by role, complete
 * sentences, and the SAME words as the screen. Every piece of answer feedback
 * and each debrief question is spoken too; those lines are built from the
 * content by app/explorers/extensions/voice.ts, and content.test.ts checks
 * every one here word for word, and that its clip is recorded.
 *
 * Record: node --env-file=.env.local scripts/generate-explorers-wren-mission.mjs 06ext --takes 1 --no-retake
 * (add --only <clip> or --skip <clip,clip> to leave signed-off clips alone)
 */
export const mission06extVoiceScripts = {
  "/audio/wren/m06-ext-briefing.mp3":
    "[warm] Welcome back, Agent. You closed Social Engineering, but SIREN hasn't packed up. She's working on Omar's squad, the Night Owls, sweetly and patiently. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",
  "/audio/wren/m06-ext-s1.mp3":
    "[warm] ARC captured two of SIREN's messages to Omar's squad. Tap every line that pulls a lever. Leave the ordinary lines alone, and the ask itself too. The ask is what the levers push you towards.",
  "/audio/wren/m06-ext-s2.mp3":
    "[warm] SIREN tried again with Omar, slower this time, as a new friend called Pip. ARC replayed the whole chat. Before each move lands, call what comes next. Then pick the reason why.",
  "/audio/wren/m06-ext-s3.mp3":
    "[warm] Last stage, Agent. Pip got nowhere with Omar, so she's turned to his squadmate Bea. Bea has forwarded you the message, and her thumb is over send. Help her, one step at a time.",
  "/audio/wren/m06-ext-debrief.mp3":
    "[proud] That's the carnival packed away for good, Agent. You found all six levers, read a slow con one move ahead, and helped Bea name the trick out loud. SIREN's sweet talk has nothing left to pull. Extension done.",

  // Stage 1, find the levers (spot): every piece of feedback, then the closing line
  "/audio/wren/m06-ext-s1-news.mp3":
    "[warm] Plain news. It pushes no feeling at all, so it isn't a lever.",
  "/audio/wren/m06-ext-s1-organiser.mp3":
    "[warm] Authority. It's a title anyone can type, there to make her ask feel normal.",
  "/audio/wren/m06-ext-s1-places.mp3":
    "[warm] Scarcity. Only four left makes a squad grab before it thinks.",
  "/audio/wren/m06-ext-s1-clock.mp3":
    "[warm] Hurry. Fifteen minutes is there to stop you thinking, not to help you.",
  "/audio/wren/m06-ext-s1-saturday.mp3":
    "[warm] Just a time for the matches. It pushes no feeling, so leave it.",
  "/audio/wren/m06-ext-s1-login.mp3":
    "[warm] That's the ask itself, not a lever. The levers are the lines pushing you to say yes to it.",
  "/audio/wren/m06-ext-s1-notice-done.mp3":
    "[warm] Three levers in one polite notice: authority, scarcity and hurry, all pushing towards one login. Now for the message Omar got next.",
  "/audio/wren/m06-ext-s1-funniest.mp3":
    "[warm] Liking. A big compliment from someone he met a week ago, so a yes feels friendly.",
  "/audio/wren/m06-ext-s1-skin.mp3":
    "[warm] Payback. A small gift, then a reminder of it, so he feels he owes her.",
  "/audio/wren/m06-ext-s1-gg.mp3":
    "[warm] Just friendly chat about a match. It pushes no feeling, so leave it.",
  "/audio/wren/m06-ext-s1-blame.mp3":
    "[warm] Fear. Something bad happens unless he goes along with it, and the blame lands on him.",
  "/audio/wren/m06-ext-s1-send.mp3":
    "[warm] That's the ask again, not a lever. It's the same login the notice wanted.",
  "/audio/wren/m06-ext-s1-solved.mp3":
    "[warm] Six levers found, three in each message. Authority, scarcity and hurry in the notice, then liking, payback and fear in the DM. Every one pushed towards the same login.",

  // Stage 2, one move ahead (verdict): every piece of feedback, then the closing line
  "/audio/wren/m06-ext-s2-yes.mp3":
    "[warm] Right. Now, why?",
  "/audio/wren/m06-ext-s2-warm-no.mp3":
    "[warm] Not quite. Look at what she's doing in this message. Is she asking for anything yet?",
  "/audio/wren/m06-ext-s2-warm-1.mp3":
    "[warm] Not this kind. A stranger who asks straight away gets a no. The friendliness has to come first.",
  "/audio/wren/m06-ext-s2-warm-2.mp3":
    "[warm] Right. A friend's ask is hard to refuse, so she spends days becoming a friend first.",
  "/audio/wren/m06-ext-s2-warm-3.mp3":
    "[warm] A con doesn't lose interest. It's patient, because the ask at the end is the whole point.",
  "/audio/wren/m06-ext-s2-warm-4.mp3":
    "[warm] Friendly isn't the same as harmless. The kindness is the set-up.",
  "/audio/wren/m06-ext-s2-story-no.mp3":
    "[warm] Not quite. After four days of being lovely, why would she tell him about a problem?",
  "/audio/wren/m06-ext-s2-story-1.mp3":
    "[warm] That's what it's dressed up as. But a con shares a problem so it can hand you the fix.",
  "/audio/wren/m06-ext-s2-story-2.mp3":
    "[warm] That has nothing to do with what she does next. Watch what the story is for.",
  "/audio/wren/m06-ext-s2-story-3.mp3":
    "[warm] Right. The problem comes first, so that when the favour arrives, saying no feels unkind.",
  "/audio/wren/m06-ext-s2-story-4.mp3":
    "[warm] A con never invites an adult in. Adults are exactly who would spot it.",
  "/audio/wren/m06-ext-s2-no-no.mp3":
    "[warm] Not quite. Think about what she still wants, even after his no.",
  "/audio/wren/m06-ext-s2-no-1.mp3":
    "[warm] Right. A con never ends politely. She'll say she was kind to him, and that he's a bad friend. That's payback and fear together.",
  "/audio/wren/m06-ext-s2-no-2.mp3":
    "[warm] Hurt can be real, but this follows a code ask. Hurt that comes with a demand is a tool.",
  "/audio/wren/m06-ext-s2-no-3.mp3":
    "[warm] Polite isn't the plan. The plan is the code, so she pushes harder.",
  "/audio/wren/m06-ext-s2-no-4.mp3":
    "[warm] Guilt works on anyone kind. That's exactly why she uses it.",
  "/audio/wren/m06-ext-s2-named-no.mp3":
    "[warm] Not quite. Think about how a lever feels once it has a name.",
  "/audio/wren/m06-ext-s2-named-1.mp3":
    "[warm] Pip can't hear him. It works because of what it does to Omar, not to her.",
  "/audio/wren/m06-ext-s2-named-2.mp3":
    "[warm] Pip's feelings don't change at all. Omar's do.",
  "/audio/wren/m06-ext-s2-named-3.mp3":
    "[warm] Levers work on anyone, tired or not. Naming them is what stops them.",
  "/audio/wren/m06-ext-s2-named-4.mp3":
    "[warm] Right. Pressure only works while it feels like his own. Seen from outside, it's just a trick with a name.",
  "/audio/wren/m06-ext-s2-solved.mp3":
    "[warm] Four moves, four calls. Friendship first, then a sad story, then guilt when he said no. And the spell broke the moment he named it.",

  // Stage 3, name it, kill it (response): every piece of feedback, then the closing line
  "/audio/wren/m06-ext-s3-stop-1.mp3":
    "[warm] The code goes to Pip, and the key to an account goes with it. The five minutes were never real. Rushing is the hurry lever doing its job. Stop first. Try this step again.",
  "/audio/wren/m06-ext-s3-stop-2.mp3":
    "[warm] Bea puts her phone face down. The five minutes pass, and nothing bad happens. Right. The clock is there to stop her thinking. Stopping is how she gets her thinking back.",
  "/audio/wren/m06-ext-s3-stop-3.mp3":
    "[warm] Pip has a sad answer ready, and a brand new deadline. Talking to the con gives it more time to pull. Stop first. Try this step again.",
  "/audio/wren/m06-ext-s3-stop-4.mp3":
    "[warm] Now Omar is in the firing line again. Passing the ask on just moves the danger. Stop, and send nothing. Try this step again.",
  "/audio/wren/m06-ext-s3-levers-1.mp3":
    "[warm] Bea looks for them, but they aren't there. Nothing is running out, there's no title, and no favour is owed. None of those are in it. Read it line by line, and name the feeling each part pushes. Try this step again.",
  "/audio/wren/m06-ext-s3-levers-2.mp3":
    "[warm] Bea spots the clock, but misses the rest, and she still feels awful about the squad. Hurry is there, but it isn't alone. Two more levers are stacked on top of it. Try this step again.",
  "/audio/wren/m06-ext-s3-levers-3.mp3":
    "[warm] Bea reads it again. Kinder than him is liking. Five minutes is hurry. Telling the squad is fear. Right. Three levers, stacked in one message. Seen from outside, each one is just a tool.",
  "/audio/wren/m06-ext-s3-levers-4.mp3":
    "[warm] Bea feels sorry for Pip, and picks her phone back up. Upset can be real, but this comes with a clock, a threat and a code ask. That's a con. Try this step again.",
  "/audio/wren/m06-ext-s3-say-1.mp3":
    "[warm] Bea goes red, and starts defending Pip to defend herself. Shame glues people to scams. Name the trick, never the person. Try this step again.",
  "/audio/wren/m06-ext-s3-say-2.mp3":
    "[warm] Bea is left alone with the pressure, and the clock in her head. Saying nothing leaves the levers working in the dark. Try this step again.",
  "/audio/wren/m06-ext-s3-say-3.mp3":
    "[warm] The chat's gone, but Bea hasn't seen the trick. The next con will catch her. Deleting it hides the levers without breaking them. Bea needs to see them for herself. Try this step again.",
  "/audio/wren/m06-ext-s3-say-4.mp3":
    "[warm] You say it together. That's liking, that's hurry, that's fear. Bea laughs. Named, it looks silly. Right. Name the trick, never the person. Now Bea owns the trick for good.",
  "/audio/wren/m06-ext-s3-code-1.mp3":
    "[warm] Bea sees it now. Whoever holds the code can open the account. No real friend needs it. Right. A real friend never needs your password or your code.",
  "/audio/wren/m06-ext-s3-code-2.mp3":
    "[warm] If Bea believed that, the code would go, and the account with it. A login code is a key. Handing it over opens the door. Try this step again.",
  "/audio/wren/m06-ext-s3-code-3.mp3":
    "[warm] Pip would pass her own test, with an account in her hands. Real friendship never needs a code to prove it. Try this step again.",
  "/audio/wren/m06-ext-s3-code-4.mp3":
    "[warm] There's no reward. There's only an account, and someone trying to get into it. Nothing in the message mentions a reward. It's a code, and codes open accounts. Try this step again.",
  "/audio/wren/m06-ext-s3-adult-1.mp3":
    "[warm] Pip sends a hurt reply, and a fresh clock, and the pressure starts all over again. Arguing gives the con another chance to pull. Tell someone who can help. Try this step again.",
  "/audio/wren/m06-ext-s3-adult-2.mp3":
    "[warm] Bea shows her dad. Together they report Pip's account and block it, and Bea warns Omar. Right. A second pair of eyes, and a report, stop Pip trying the next player.",
  "/audio/wren/m06-ext-s3-adult-3.mp3":
    "[warm] Bea keeps quiet, and Pip moves on to the next squadmate. Secrecy is how cons survive. Nobody is in trouble for nearly falling for one. Try this step again.",
  "/audio/wren/m06-ext-s3-adult-4.mp3":
    "[warm] Pip messages again at midnight, with a new clock. Cons never end politely. They push harder. Try this step again.",
  "/audio/wren/m06-ext-s3-solved.mp3":
    "[warm] Bea's safe, and so is the account. She stopped, named all three levers, laughed at the trick, kept the code and told an adult. Named levers have no power left.",

  // The agent debrief: each question, then the reason for every option
  "/audio/wren/m06-ext-q1.mp3":
    "[warm] The squad notice was polite from start to finish. Why was it still a con?",
  "/audio/wren/m06-ext-q1-1.mp3":
    "[warm] Real organisers post notices too. What gave this one away was the push towards a login. Have another go.",
  "/audio/wren/m06-ext-q1-2.mp3":
    "[warm] Reading is fine. Polite or not, the giveaway is the pressure behind the ask. Have another go.",
  "/audio/wren/m06-ext-q1-3.mp3":
    "[warm] Right. A lever doesn't have to be rude. Authority, scarcity and hurry did the pushing, all very politely.",
  "/audio/wren/m06-ext-q1-4.mp3":
    "[warm] Strangers post real notices too. The levers and the login ask are what made it a con. Have another go.",

  "/audio/wren/m06-ext-q2.mp3":
    "[warm] Pip spent days being friendly before she asked for anything. Why wait?",
  "/audio/wren/m06-ext-q2-1.mp3":
    "[warm] Right. Liking gets built before it gets used. The days of friendliness were the set-up.",
  "/audio/wren/m06-ext-q2-2.mp3":
    "[warm] A con doesn't forget. The wait was part of the plan. Have another go.",
  "/audio/wren/m06-ext-q2-3.mp3":
    "[warm] Rules don't stop a con. Waiting works because a friend is harder to say no to. Have another go.",
  "/audio/wren/m06-ext-q2-4.mp3":
    "[warm] His skill was never the point. The friendship was being built to be used. Have another go.",

  "/audio/wren/m06-ext-q3.mp3":
    "[warm] There was a five-minute clock in Pip's message to Bea. Why did Bea need to name the other two levers as well?",
  "/audio/wren/m06-ext-q3-1.mp3":
    "[warm] Hurry was just one of three. Liking and fear were still pulling. Have another go.",
  "/audio/wren/m06-ext-q3-2.mp3":
    "[warm] Right. The clock was only one push. Until fear had a name too, Bea still worried about the squad.",
  "/audio/wren/m06-ext-q3-3.mp3":
    "[warm] The message stays where it is. Naming changes how Bea feels about it. Have another go.",
  "/audio/wren/m06-ext-q3-4.mp3":
    "[warm] Naming doesn't change what Pip does. It changes how Bea feels. Have another go.",

  "/audio/wren/m06-ext-q4.mp3":
    "[warm] Why was teasing Bea about nearly falling for it the wrong way to help her?",
  "/audio/wren/m06-ext-q4-1.mp3":
    "[warm] Even between friends, shame makes people defend the con. Have another go.",
  "/audio/wren/m06-ext-q4-2.mp3":
    "[warm] That would be good. The trouble is that shame makes her defend Pip instead. Have another go.",
  "/audio/wren/m06-ext-q4-3.mp3":
    "[warm] She was about to send the code. The problem was the teasing, not the truth. Have another go.",
  "/audio/wren/m06-ext-q4-4.mp3":
    "[warm] Right. Name the trick, never the person. Then she owns the trick instead of hiding from it.",

  "/audio/wren/m06-ext-q5.mp3":
    "[warm] Bea said it was only a code, not her password. Why is a code still never a favour?",
  "/audio/wren/m06-ext-q5-1.mp3":
    "[warm] Not even with friends. A real friend never needs your code. Have another go.",
  "/audio/wren/m06-ext-q5-2.mp3":
    "[warm] Right. Whoever holds the code can walk in. No real friend needs your key.",
  "/audio/wren/m06-ext-q5-3.mp3":
    "[warm] Even a short-lived code opens the door while it works. That's all a con needs. Have another go.",
  "/audio/wren/m06-ext-q5-4.mp3":
    "[warm] A code opens it just as well. That's why Pip wanted one. Have another go.",
};
