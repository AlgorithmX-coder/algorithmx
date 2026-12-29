/**
 * WREN's spoken scripts for the Case 07 extension ("Borrowed Hands"),
 * separate from the on-screen text in app/explorers/extensions/case07.ts.
 * Same standard as mission01ext.mjs: one [tag] at the start by role, complete
 * sentences, and the SAME words as the screen. Every piece of answer feedback
 * and each debrief question is spoken too; those lines are built from the
 * content by app/explorers/extensions/voice.ts, and content.test.ts checks
 * every one here word for word, and that its clip is recorded.
 *
 * Record: node --env-file=.env.local scripts/generate-explorers-wren-mission.mjs 07ext --takes 1 --no-retake
 * (add --only <clip> or --skip <clip,clip> to leave signed-off clips alone)
 */
export const mission07extVoiceScripts = {
  "/audio/wren/m07-ext-briefing.mp3":
    "[warm] Welcome back, Agent. You closed Account Takeover, but MIMIC is wearing a new face. This time it belongs to Ava, and it's been messaging her best friend, Kemi. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",
  "/audio/wren/m07-ext-s1.mp3":
    "[warm] This is Ava's real account, and today it's been messaging Kemi. Sort each message. Is it a weird ask, a cover story, or just Ava's style?",
  "/audio/wren/m07-ext-s2.mp3":
    "[warm] Now Kemi has to settle it. At each moment, pick the right move. Then pick the reason why.",
  "/audio/wren/m07-ext-s3.mp3":
    "[warm] Last stage, Agent. Kemi caught Ava at lunch. Ava never sent any of it, so her account has been taken. Kemi has forwarded you what it just sent to the class group. Help her put it right, one step at a time.",
  "/audio/wren/m07-ext-debrief.mp3":
    "[proud] Right face, wrong hands, and you caught it every time, Agent. You read the costume, switched the channel and ran a clean rescue with Kemi. MIMIC is going to need a new face. Extension done.",

  // Stage 1, read the costume (sort): every piece of feedback, then the closing line
  "/audio/wren/m07-ext-s1-panic.mp3":
    "[warm] A panic open. The rush is the costume talking, so Kemi doesn't stop to check.",
  "/audio/wren/m07-ext-s1-panic-hint.mp3":
    "[warm] Look again. Does it ask for anything yet, or is it setting the mood?",
  "/audio/wren/m07-ext-s1-code.mp3":
    "[warm] A code ask. A code is a key to an account, and real friends never ask for your key.",
  "/audio/wren/m07-ext-s1-code-hint.mp3":
    "[warm] Look again. What is she asking Kemi to hand over?",
  "/audio/wren/m07-ext-s1-hi.mp3":
    "[warm] Pure Ava, slang and all. A copycat copies her voice first, so it proves nothing either way.",
  "/audio/wren/m07-ext-s1-hi-hint.mp3":
    "[warm] Look again. Does it ask for anything, or push any feeling?",
  "/audio/wren/m07-ext-s1-phone.mp3":
    "[warm] An excuse, handed over before Kemi asked anything. It explains away whatever looks odd, so she won't check.",
  "/audio/wren/m07-ext-s1-phone-hint.mp3":
    "[warm] Look again. Why would she explain herself before Kemi has asked anything?",
  "/audio/wren/m07-ext-s1-secret.mp3":
    "[warm] Secrecy. It quietly unplugs everyone who would catch the trick.",
  "/audio/wren/m07-ext-s1-secret-hint.mp3":
    "[warm] Look again. Who does this keep out of the loop?",
  "/audio/wren/m07-ext-s1-rematch.mp3":
    "[warm] Banter, with no ask and no pressure. Anyone who read their old chats could copy it.",
  "/audio/wren/m07-ext-s1-rematch-hint.mp3":
    "[warm] Look again. Is there an ask in it, or just a joke between friends?",
  "/audio/wren/m07-ext-s1-money.mp3":
    "[warm] A money ask, with the story saved for later. Money from any account sets off the alarm.",
  "/audio/wren/m07-ext-s1-money-hint.mp3":
    "[warm] Look again. What does she want Kemi to send?",
  "/audio/wren/m07-ext-s1-nan.mp3":
    "[warm] An excuse that blocks a call. It's there to stop Kemi checking on another channel.",
  "/audio/wren/m07-ext-s1-nan-hint.mp3":
    "[warm] Look again. What would Kemi normally do to check, and what does this stop?",
  "/audio/wren/m07-ext-s1-homework.mp3":
    "[warm] Friends ask about homework all the time. It's ordinary, so it proves nothing.",
  "/audio/wren/m07-ext-s1-homework-hint.mp3":
    "[warm] Look again. Is this a weird ask, or something friends ask every day?",
  "/audio/wren/m07-ext-s1-solved.mp3":
    "[warm] Nine messages, three piles. Three weird asks: a code, money and secrecy. Three cover stories: a panic and two excuses. And three that were just her style, which anyone can copy. Reading alone can't tell you whose hands are typing.",

  // Stage 2, switch the channel (verdict): every piece of feedback, then the closing line
  "/audio/wren/m07-ext-s2-yes.mp3":
    "[warm] Right. Now, why?",
  "/audio/wren/m07-ext-s2-call-no.mp3":
    "[warm] Not quite. Think about who is holding this chat right now.",
  "/audio/wren/m07-ext-s2-call-1.mp3":
    "[warm] They're real, because the account is real. They can't tell you whose hands are on it.",
  "/audio/wren/m07-ext-s2-call-2.mp3":
    "[warm] Speed isn't the point. Where you check is.",
  "/audio/wren/m07-ext-s2-call-3.mp3":
    "[warm] Right. MIMIC only grabbed one channel, the chat. Step out of it, and the costume can't follow.",
  "/audio/wren/m07-ext-s2-call-4.mp3":
    "[warm] She might not pick up at once. What matters is that a call reaches the real Ava, not the account.",
  "/audio/wren/m07-ext-s2-school-no.mp3":
    "[warm] Not quite. The excuse blocked one way of checking. Is there a way the chat can't reach?",
  "/audio/wren/m07-ext-s2-school-1.mp3":
    "[warm] Right. The excuse blocked a call, so use school instead. MIMIC has the chat, not the corridor.",
  "/audio/wren/m07-ext-s2-school-2.mp3":
    "[warm] MIMIC has years of their chat history to look the answer up in. Ask it somewhere else.",
  "/audio/wren/m07-ext-s2-school-3.mp3":
    "[warm] An excuse handed over before you ask is a cover story. It's there to stop the check.",
  "/audio/wren/m07-ext-s2-school-4.mp3":
    "[warm] A call, a knock on the door or a parent would work too. Any channel MIMIC doesn't hold.",
  "/audio/wren/m07-ext-s2-backup-no.mp3":
    "[warm] Not quite. Two accounts, both wearing Ava's name. Can either chat settle it?",
  "/audio/wren/m07-ext-s2-backup-1.mp3":
    "[warm] Anyone can send a warning. This one still ends with a code ask.",
  "/audio/wren/m07-ext-s2-backup-2.mp3":
    "[warm] Right. Either account could be a costume. Only the real Ava, off both apps, can settle it.",
  "/audio/wren/m07-ext-s2-backup-3.mp3":
    "[warm] A new account is easy to make in anyone's name.",
  "/audio/wren/m07-ext-s2-backup-4.mp3":
    "[warm] Accounts aren't phones. Anyone can open one in Ava's name.",
  "/audio/wren/m07-ext-s2-mine-no.mp3":
    "[warm] Not quite. Whose phone did the code land on, and why might that be?",
  "/audio/wren/m07-ext-s2-mine-1.mp3":
    "[warm] Real codes are the riskiest to share, because they really work.",
  "/audio/wren/m07-ext-s2-mine-2.mp3":
    "[warm] Codes don't go astray like that. It came to her phone because it belongs to her account.",
  "/audio/wren/m07-ext-s2-mine-3.mp3":
    "[warm] Feelings are the lever here. The real Ava would never want Kemi's code.",
  "/audio/wren/m07-ext-s2-mine-4.mp3":
    "[warm] Right. Someone is trying to get into Kemi's own account. The code is the key, so it stays hers.",
  "/audio/wren/m07-ext-s2-solved.mp3":
    "[warm] Four moments, four right moves. A call, the corridor at school, the real Ava off both apps, and a code that stayed with its owner. Faces lie. Channels don't.",

  // Stage 3, run the rescue (response): every piece of feedback, then the closing line
  "/audio/wren/m07-ext-s3-reply-1.mp3":
    "[warm] Now MIMIC knows he's been spotted. He races through Ava's friends before anyone can stop him. Never tip off a thief mid-theft. Say nothing to the account. Try this step again.",
  "/audio/wren/m07-ext-s3-reply-2.mp3":
    "[warm] The account hears nothing, so MIMIC thinks he's safe. That buys Ava time to get it back. Right. Every move to fix this happens off his channel, where he can't see it.",
  "/audio/wren/m07-ext-s3-reply-3.mp3":
    "[warm] He tries it, it fails, and now he knows someone is onto him. Playing games with him still tips him off. Send nothing. Try this step again.",
  "/audio/wren/m07-ext-s3-reply-4.mp3":
    "[warm] He sees it, and knows he's been caught. He moves faster. Anything sent to the account tells him he's spotted. Send nothing. Try this step again.",
  "/audio/wren/m07-ext-s3-report-1.mp3":
    "[warm] Kemi doesn't have Ava's login, and she shouldn't. Only Ava can get her own account back. Never sign in as someone else. The account's owner reports it. Try this step again.",
  "/audio/wren/m07-ext-s3-report-2.mp3":
    "[warm] MIMIC keeps wearing Ava for days, messaging everyone she knows. A stolen account doesn't come back on its own. Someone has to report it. Try this step again.",
  "/audio/wren/m07-ext-s3-report-3.mp3":
    "[warm] Ava and her mum report the theft in the real PixelPlay app, and start getting the account back. Right. The real owner, with a trusted adult, on the real app. That's how a face gets returned.",
  "/audio/wren/m07-ext-s3-report-4.mp3":
    "[warm] Lots of people hear about it, but PixelPlay doesn't. Nothing gets fixed. Posting isn't reporting. The report goes to the app, from Ava. Try this step again.",
  "/audio/wren/m07-ext-s3-warn-1.mp3":
    "[warm] The screenshot carries MIMIC's link into every group in school. Two people tap it. Sharing the bait just spreads the bait. Warn people in plain words. Try this step again.",
  "/audio/wren/m07-ext-s3-warn-2.mp3":
    "[warm] Everyone gets the warning, and nobody gets the link. Two friends who nearly tapped it don't. Right. Plain words, no links and no screenshots. The warning carries no bait.",
  "/audio/wren/m07-ext-s3-warn-3.mp3":
    "[warm] Classmates keep tapping the link, thinking it really is from Ava. Silence lets the bait keep working. A plain warning stops it. Try this step again.",
  "/audio/wren/m07-ext-s3-warn-4.mp3":
    "[warm] The warning goes out, and so does the link inside it. Forwarding it forwards the bait. Write a fresh, plain warning instead. Try this step again.",
  "/audio/wren/m07-ext-s3-code-1.mp3":
    "[warm] Kemi kept the code to herself, so they never got in. She changes her password to be safe. Right. A code you never asked for means someone is at your door. The code stays yours.",
  "/audio/wren/m07-ext-s3-code-2.mp3":
    "[warm] She'd treat a key like a prize, and might hand it over next time. Login codes aren't prizes. They're keys to an account. Try this step again.",
  "/audio/wren/m07-ext-s3-code-3.mp3":
    "[warm] She'd ignore the warning sign, and leave her door unwatched. Codes don't arrive by accident. Someone asked for one in her name. Try this step again.",
  "/audio/wren/m07-ext-s3-code-4.mp3":
    "[warm] There's no hello in a login code. A login code only opens a door. It isn't a message. Try this step again.",
  "/audio/wren/m07-ext-s3-check-1.mp3":
    "[warm] Now one stolen password opens two accounts. Never share a password, even with a best friend. Try this step again.",
  "/audio/wren/m07-ext-s3-check-2.mp3":
    "[warm] That's exactly what MIMIC was counting on. Trust the friend, not the account. Accounts can be borrowed. Try this step again.",
  "/audio/wren/m07-ext-s3-check-3.mp3":
    "[warm] MIMIC reads their old chats and finds the answer. The question has to be asked off the app, where the copycat can't look it up. Try this step again.",
  "/audio/wren/m07-ext-s3-check-4.mp3":
    "[warm] They pick one only the two of them know. If either account acts strange, they switch channels and ask it. Right. A secret question, asked on a channel the copycat doesn't hold, beats any costume.",
  "/audio/wren/m07-ext-s3-solved.mp3":
    "[warm] Ava's getting her face back. Kemi tipped nobody off, and Ava reported it with her mum. The warning carried no bait, Kemi's code stayed hers, and they have a check question now. Protocol beats a hunch.",

  // The agent debrief: each question, then the reason for every option
  "/audio/wren/m07-ext-q1.mp3":
    "[warm] The nine messages came from Ava's real account, with her real photo. Why didn't that prove Ava sent them?",
  "/audio/wren/m07-ext-q1-1.mp3":
    "[warm] Not this time. The photo really was Ava's, because the account really was. Have another go.",
  "/audio/wren/m07-ext-q1-2.mp3":
    "[warm] Right. Accounts get borrowed. The only question is who's holding it.",
  "/audio/wren/m07-ext-q1-3.mp3":
    "[warm] She does, and it was hers. That's exactly why it fooled people. Have another go.",
  "/audio/wren/m07-ext-q1-4.mp3":
    "[warm] The photo was right there. It just couldn't tell you whose hands were typing. Have another go.",

  "/audio/wren/m07-ext-q2.mp3":
    "[warm] Why couldn't Kemi settle it by asking, in the chat, a question only Ava would know?",
  "/audio/wren/m07-ext-q2-1.mp3":
    "[warm] She'd remember. The trouble is that MIMIC can look it up. Have another go.",
  "/audio/wren/m07-ext-q2-2.mp3":
    "[warm] They don't. The question just reaches MIMIC, who's holding the chat. Have another go.",
  "/audio/wren/m07-ext-q2-3.mp3":
    "[warm] It isn't rude at all. It just has to be asked somewhere else. Have another go.",
  "/audio/wren/m07-ext-q2-4.mp3":
    "[warm] Right. He has years of their messages to look the answer up in. Ask it on a channel he doesn't hold.",

  "/audio/wren/m07-ext-q3.mp3":
    "[warm] Ava's account said she couldn't take a call because of the signal at her nan's. Why was that a warning sign?",
  "/audio/wren/m07-ext-q3-1.mp3":
    "[warm] Right. A cover story that stops you checking is there for a reason. Switch to another channel.",
  "/audio/wren/m07-ext-q3-2.mp3":
    "[warm] Plenty do. The problem isn't the signal. It's what the excuse stops you doing. Have another go.",
  "/audio/wren/m07-ext-q3-3.mp3":
    "[warm] School, a knock on the door, a parent: any channel MIMIC doesn't hold will do. Have another go.",
  "/audio/wren/m07-ext-q3-4.mp3":
    "[warm] They do, all the time. The excuse matters because of what it blocks. Have another go.",

  "/audio/wren/m07-ext-q4.mp3":
    "[warm] Why did Kemi's warning to the class work better as plain words than as a screenshot?",
  "/audio/wren/m07-ext-q4-1.mp3":
    "[warm] Speed isn't the issue. What's inside the screenshot is. Have another go.",
  "/audio/wren/m07-ext-q4-2.mp3":
    "[warm] Maybe, but the real reason is what a screenshot carries. Have another go.",
  "/audio/wren/m07-ext-q4-3.mp3":
    "[warm] Right. A screenshot spreads MIMIC's link to everyone it warns. Plain words carry no bait.",
  "/audio/wren/m07-ext-q4-4.mp3":
    "[warm] Rules aren't the point. The link inside the screenshot is. Have another go.",

  "/audio/wren/m07-ext-q5.mp3":
    "[warm] The login code was meant for Kemi's own account. Why does a code you never asked for mean trouble?",
  "/audio/wren/m07-ext-q5-1.mp3":
    "[warm] Right. Someone is at your door, asking for the key. Keep it, and the door stays shut.",
  "/audio/wren/m07-ext-q5-2.mp3":
    "[warm] Codes don't arrive because of a fault. Someone asked for one in your name. Have another go.",
  "/audio/wren/m07-ext-q5-3.mp3":
    "[warm] A login code isn't a present. It's a key to your account. Have another go.",
  "/audio/wren/m07-ext-q5-4.mp3":
    "[warm] Your phone is fine. The code came because someone tried to sign in as you. Have another go.",
};
