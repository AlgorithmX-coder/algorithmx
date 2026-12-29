/**
 * WREN's spoken scripts for the Case 17 extension ("Read Sideways"),
 * separate from the on-screen text in app/explorers/extensions/case17.ts.
 * Same standard as mission01ext.mjs: one [tag] at the start by role, complete
 * sentences, and the SAME words as the screen. Every piece of answer feedback
 * and each debrief question is spoken too; those lines are built from the
 * content by app/explorers/extensions/voice.ts, and content.test.ts checks
 * every one here word for word, and that its clip is recorded.
 *
 * Record: node --env-file=.env.local scripts/generate-explorers-wren-mission.mjs 17ext --takes 1 --no-retake
 * (add --only <clip> or --skip <clip,clip> to leave signed-off clips alone)
 */
export const mission17extVoiceScripts = {
  "/audio/wren/m17-ext-briefing.mp3":
    "[warm] Welcome back, Agent. You closed Deepfake, but GHOSTWRITER's mill is turning again, and Grace's school is right in its path. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",
  "/audio/wren/m17-ext-s1.mp3":
    "[warm] First, today's catch. Nothing here has a pixel clue, so squinting won't help. For each thing, ask one question. Who benefits if you believe it? Then tap everything made to order.",
  "/audio/wren/m17-ext-s2.mp3":
    "[warm] Now the claim that's going round. Grace opened a second tab to check it. Sort everything she found. Does it prove nothing, give her a lead to check, or is it a real check?",
  "/audio/wren/m17-ext-s3.mp3":
    "[warm] Last stage, Agent. A new fake is going round, and this one is about Grace's own school. She's forwarded it to you. Help her stop it, one step at a time.",
  "/audio/wren/m17-ext-debrief.mp3":
    "[proud] Mill stilled, Agent. You asked who benefits, read sideways, and stopped a fake without spreading it or shaming anyone. GHOSTWRITER can write anything he likes. You check it in a second tab. Extension done.",

  // Stage 1, who benefits (spot): every piece of feedback, then the closing line
  "/audio/wren/m17-ext-s1-singer.mp3":
    "[warm] Who benefits? Whoever wants the shock and the shares. A screenshot is a claim, never proof.",
  "/audio/wren/m17-ext-s1-sports.mp3":
    "[warm] The school's own site, saying something dull. Nobody gains a thing if you believe it.",
  "/audio/wren/m17-ext-s1-footballer.mp3":
    "[warm] Who benefits? Whoever put that code in the comments. A famous face can be made to say anything now.",
  "/audio/wren/m17-ext-s1-weather.mp3":
    "[warm] A forecast sells nothing and shocks nobody. There's no customer for a fake here.",
  "/audio/wren/m17-ext-s1-leak.mp3":
    "[warm] Who benefits? A day-old account that wants followers, fast. A leak is the oldest bait there is.",
  "/audio/wren/m17-ext-s1-drama.mp3":
    "[warm] A small change from a club she knows. Nobody wins anything from a fake rehearsal.",
  "/audio/wren/m17-ext-s1-feeds-done.mp3":
    "[warm] Three made to order: the screenshot, the video and the leak. Each one had a customer. Now a harder set. Reviews.",
  "/audio/wren/m17-ext-s1-today.mp3":
    "[warm] A day-old account with one job. The one who gains is whoever sells the game.",
  "/audio/wren/m17-ext-s1-repeat.mp3":
    "[warm] Mixed, specific and a bit grumpy. That's what a real player sounds like.",
  "/audio/wren/m17-ext-s1-twelve.mp3":
    "[warm] Twelve people don't write the same sentence. Reviews get bought by the bucket.",
  "/audio/wren/m17-ext-s1-brother.mp3":
    "[warm] A real moan about adverts. Nobody gains from writing that.",
  "/audio/wren/m17-ext-s1-factory.mp3":
    "[warm] Two hundred games in one week? That's a review factory, not a player.",
  "/audio/wren/m17-ext-s1-crash.mp3":
    "[warm] A small, boring problem, told plainly. That's a real player, not a customer.",
  "/audio/wren/m17-ext-s1-solved.mp3":
    "[warm] Three more made to order: the day-old account, the copied sentence and the review factory. Pixel clues fade. Who benefits never does.",

  // Stage 2, the second tab (sort): every piece of feedback, then the closing line
  "/audio/wren/m17-ext-s2-site.mp3":
    "[warm] That's the claim's own house, vouching for itself. A site can say anything about its own story.",
  "/audio/wren/m17-ext-s2-site-hint.mp3":
    "[warm] Where did this come from? Outside the claim, or part of it?",
  "/audio/wren/m17-ext-s2-about.mp3":
    "[warm] About pages are the storyteller's home turf. Anyone can call themselves trusted.",
  "/audio/wren/m17-ext-s2-about-hint.mp3":
    "[warm] Who wrote this page? The same people as the claim?",
  "/audio/wren/m17-ext-s2-shares.mp3":
    "[warm] Shares measure spread, not truth. Fakes travel fast because they're built to.",
  "/audio/wren/m17-ext-s2-shares-hint.mp3":
    "[warm] Does a big number check anything, or does it just count?",
  "/audio/wren/m17-ext-s2-sure.mp3":
    "[warm] Confidence is its style, not its homework. It sounds just as sure when it's wrong.",
  "/audio/wren/m17-ext-s2-sure-hint.mp3":
    "[warm] Did the chatbot point anywhere she could look? Or did it just sound sure?",
  "/audio/wren/m17-ext-s2-named.mp3":
    "[warm] Leads, not answers. They're worth checking, but only a second tab can say if they're real.",
  "/audio/wren/m17-ext-s2-named-hint.mp3":
    "[warm] Has anyone looked at those two sites yet?",
  "/audio/wren/m17-ext-s2-comment.mp3":
    "[warm] A pointer, not proof. It tells her where to look, so she looks.",
  "/audio/wren/m17-ext-s2-comment-hint.mp3":
    "[warm] Has anyone checked this yet, or does it only point somewhere?",
  "/audio/wren/m17-ext-s2-news.mp3":
    "[warm] The real source, checked by her. Silence where the news should be.",
  "/audio/wren/m17-ext-s2-news-hint.mp3":
    "[warm] Where did she find this, and who runs that page?",
  "/audio/wren/m17-ext-s2-two.mp3":
    "[warm] Checked, and empty. The chatbot made one site up. That's why AI gives leads, never answers.",
  "/audio/wren/m17-ext-s2-two-hint.mp3":
    "[warm] She opened these herself. What does that make this?",
  "/audio/wren/m17-ext-s2-search.mp3":
    "[warm] A real story this big would be everywhere. The claim lives only in its own echo.",
  "/audio/wren/m17-ext-s2-search-hint.mp3":
    "[warm] Is this the claim talking, or the world outside it?",
  "/audio/wren/m17-ext-s2-solved.mp3":
    "[warm] Sorted. Four things that proved nothing, two leads, and three real checks. Every real check said the same thing. Nobody real is reporting it, so the claim is empty.",

  // Stage 3, still the mill (response): every piece of feedback, then the closing line
  "/audio/wren/m17-ext-s3-hold-1.mp3":
    "[warm] The screenshot travels on, with her name on it now. A question mark on top still delivers the fake. Check before anything moves. Try this step again.",
  "/audio/wren/m17-ext-s3-hold-2.mp3":
    "[warm] The screenshot stops with her. Nothing moves until she knows. Right. Every share she skips is one less push for the mill.",
  "/audio/wren/m17-ext-s3-hold-3.mp3":
    "[warm] She finds nothing. A typed screenshot can be perfect. Pixel hunting is a race you lose. Check the claim, not the image. Try this step again.",
  "/audio/wren/m17-ext-s3-hold-4.mp3":
    "[warm] Forty more people see the screenshot, and vote. Truth isn't a vote. A poll just shows the fake to more people. Try this step again.",
  "/audio/wren/m17-ext-s3-chatbot-1.mp3":
    "[warm] She nearly shares it. The chatbot was certain, and wrong. It sounds the same when it's right and when it's wrong. Try this step again.",
  "/audio/wren/m17-ext-s3-chatbot-2.mp3":
    "[warm] It says no this time. Now she has two answers, and no proof. Asking twice proves nothing. The check happens outside the chatbot. Try this step again.",
  "/audio/wren/m17-ext-s3-chatbot-3.mp3":
    "[warm] She opens the school's own website and app in a second tab. Right. AI hands her clues to check, never the final answer.",
  "/audio/wren/m17-ext-s3-chatbot-4.mp3":
    "[warm] Now the fake has a robot vouching for it. A chatbot's answer isn't proof. Posting it spreads the fake further. Try this step again.",
  "/audio/wren/m17-ext-s3-correct-1.mp3":
    "[warm] Everyone who hadn't seen the fake sees it now, with a caption on top. A correction should never carry the fake with it. Try this step again.",
  "/audio/wren/m17-ext-s3-correct-2.mp3":
    "[warm] People get defensive, and some share it again to argue. Shame makes people defend the fake. Kind wins. Try this step again.",
  "/audio/wren/m17-ext-s3-correct-3.mp3":
    "[warm] It doesn't. A few people stay at home tomorrow, and get into trouble. Fakes don't fade by themselves. A calm correction can stop them. Try this step again.",
  "/audio/wren/m17-ext-s3-correct-4.mp3":
    "[warm] People stop forwarding. Nobody's shamed, and the fake isn't shown again. Right. No image, no shame, and the real source named. That takes the pushes away from the mill.",
  "/audio/wren/m17-ext-s3-adult-1.mp3":
    "[warm] The school hears it from her, not the chat, and the post gets checked. Right. An adult in the loop, and the report goes to the people who can take it down.",
  "/audio/wren/m17-ext-s3-adult-2.mp3":
    "[warm] The school never finds out the fake used its name. The correction helped the chat. The school still needs to know. Try this step again.",
  "/audio/wren/m17-ext-s3-adult-3.mp3":
    "[warm] A pile-on starts, and the fake gets shared again along with it. Naming and shaming spreads it further. Leave that to the school. Try this step again.",
  "/audio/wren/m17-ext-s3-adult-4.mp3":
    "[warm] Now there are two fakes, and one of them is hers. Never answer a fake with a fake. That keeps the mill turning. Try this step again.",
  "/audio/wren/m17-ext-s3-solved.mp3":
    "[warm] Mill stilled. Nothing forwarded, the chatbot used for a lead, a kind correction with no image, and a teacher in the loop. The truth is still standing, Agent.",

  // The agent debrief: each question, then the reason for every option
  "/audio/wren/m17-ext-q1.mp3":
    "[warm] The singer's screenshot had no pixel clues at all. So how could you tell?",
  "/audio/wren/m17-ext-q1-1.mp3":
    "[warm] Not always. But a screenshot is a claim, and claims get checked. Have another go.",
  "/audio/wren/m17-ext-q1-2.mp3":
    "[warm] Nothing was off. Fakes can be perfect now. That's why pixels are a dead end. Have another go.",
  "/audio/wren/m17-ext-q1-3.mp3":
    "[warm] They do. That's what makes a fake one believable. Have another go.",
  "/audio/wren/m17-ext-q1-4.mp3":
    "[warm] Right. Every fake has a customer. Find the customer, find the fake.",

  "/audio/wren/m17-ext-q2.mp3":
    "[warm] Why did twelve reviews with the same words count against the game, not for it?",
  "/audio/wren/m17-ext-q2-1.mp3":
    "[warm] Right. Copied words mean one writer and many accounts. Reviews get bought by the bucket.",
  "/audio/wren/m17-ext-q2-2.mp3":
    "[warm] The number isn't it. The matching words are. Have another go.",
  "/audio/wren/m17-ext-q2-3.mp3":
    "[warm] Plenty are real. A flood of identical ones isn't. Have another go.",
  "/audio/wren/m17-ext-q2-4.mp3":
    "[warm] New games can have real reviews. These ones were copied. Have another go.",

  "/audio/wren/m17-ext-q3.mp3":
    "[warm] Why does PixelPlay's own news page beat the linked site's About page?",
  "/audio/wren/m17-ext-q3-1.mp3":
    "[warm] Design proves nothing. Where it comes from does. Have another go.",
  "/audio/wren/m17-ext-q3-2.mp3":
    "[warm] People write them, and they write whatever they like. Have another go.",
  "/audio/wren/m17-ext-q3-3.mp3":
    "[warm] Right. The claim gets checked out in the world, not in its own house.",
  "/audio/wren/m17-ext-q3-4.mp3":
    "[warm] How often isn't it. It's who runs the page. Have another go.",

  "/audio/wren/m17-ext-q4.mp3":
    "[warm] The chatbot sounded certain. Why did Grace still check the school's app?",
  "/audio/wren/m17-ext-q4-1.mp3":
    "[warm] They can talk about anything. That's part of the problem. Have another go.",
  "/audio/wren/m17-ext-q4-2.mp3":
    "[warm] Right. Confidence is its style, not its homework. The second tab decides.",
  "/audio/wren/m17-ext-q4-3.mp3":
    "[warm] They answer anything, right or wrong. That's why she checks. Have another go.",
  "/audio/wren/m17-ext-q4-4.mp3":
    "[warm] Speed isn't it. The app is the real source. Have another go.",

  "/audio/wren/m17-ext-q5.mp3":
    "[warm] Why did Grace's correction leave the screenshot out?",
  "/audio/wren/m17-ext-q5-1.mp3":
    "[warm] Time isn't it. Attaching it would show the fake again. Have another go.",
  "/audio/wren/m17-ext-q5-2.mp3":
    "[warm] Nobody asked. She left it out to stop the fake travelling. Have another go.",
  "/audio/wren/m17-ext-q5-3.mp3":
    "[warm] That isn't it. A correction just shouldn't carry the fake with it. Have another go.",
  "/audio/wren/m17-ext-q5-4.mp3":
    "[warm] Right. A correction should never deliver the thing it's correcting.",
};
