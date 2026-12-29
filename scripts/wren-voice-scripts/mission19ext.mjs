/**
 * WREN's spoken scripts for the Case 19 extension ("Break the Chain"),
 * separate from the on-screen text in app/explorers/extensions/case19.ts.
 * Same standard as mission01ext.mjs: one [tag] at the start by role, complete
 * sentences, and the SAME words as the screen. Every piece of answer feedback
 * and each debrief question is spoken too; those lines are built from the
 * content by app/explorers/extensions/voice.ts, and content.test.ts checks
 * every one here word for word, and that its clip is recorded.
 *
 * Record: node --env-file=.env.local scripts/generate-explorers-wren-mission.mjs 19ext --takes 1 --no-retake
 * (add --only <clip> or --skip <clip,clip> to leave signed-off clips alone)
 */
export const mission19extVoiceScripts = {
  "/audio/wren/m19-ext-briefing.mp3":
    "[warm] Welcome back, Agent. You closed Attack Chain, but a new campaign is running, and Tom's football team is its target. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",
  "/audio/wren/m19-ext-s1.mp3":
    "[warm] First, the lure. Someone has done their recon on Tom's football team, so the bait knows real names and real times. Open each message, notice the feeling, check the address, then file it.",
  "/audio/wren/m19-ext-s2.mp3":
    "[warm] Now the layers. Everyone slips one day, and here are four slips from Tom's team. For each one, pick the layer that catches it, then pick the reason why.",
  "/audio/wren/m19-ext-s3.mp3":
    "[warm] Last stage, Agent. One link got through. Tom's account is sending a scam to his own team, and he's forwarded it to you. Take command with him, one step at a time.",
  "/audio/wren/m19-ext-debrief.mp3":
    "[proud] Chain broken, Agent. You saw through the lure, stacked the layers, and took command when one link got through. Calm, in order, and never alone. Extension done.",

  // Stage 1, the lure (inbox): every piece of feedback, then the closing line
  "/audio/wren/m19-ext-s1-moved.mp3":
    "[warm] It's calm and friendly, with his name, his coach and his match. That's recon at work. The bait feels personal. But the last two chunks are myschool-matchday.net, a stranger. The real school is myschool.com.",
  "/audio/wren/m19-ext-s1-hint-both-calm.mp3":
    "[warm] Look at the feeling again. Is anything here really scaring you, tempting you or rushing you? The feeling can't settle real or fake. Check the address, and read its last two chunks.",
  "/audio/wren/m19-ext-s1-hint-feeling-calm.mp3":
    "[warm] Look at the feeling again. Is anything here really scaring you, tempting you or rushing you? You got real or fake right.",
  "/audio/wren/m19-ext-s1-hint-address.mp3":
    "[warm] You got the feeling right. The feeling can't settle real or fake. Check the address, and read its last two chunks.",
  "/audio/wren/m19-ext-s1-kit.mp3":
    "[warm] It pushes a little rush, with a Friday deadline. Real messages can be in a hurry too. The last two chunks are myschool.com, the real school. And it asks for nothing but kit.",
  "/audio/wren/m19-ext-s1-hint-both-urgent.mp3":
    "[warm] Look at the feeling again. Something in this message is pushing you: fear, greed or rush. The feeling can't settle real or fake. Check the address, and read its last two chunks.",
  "/audio/wren/m19-ext-s1-hint-feeling-urgent.mp3":
    "[warm] Look at the feeling again. Something in this message is pushing you: fear, greed or rush. You got real or fake right.",
  "/audio/wren/m19-ext-s1-locked.mp3":
    "[warm] It pushes fear and rush, with a locked account and a ten-minute clock. The last two chunks are lock-notice.net, a stranger. gamehub.com is just glued on the front.",
  "/audio/wren/m19-ext-s1-signin.mp3":
    "[warm] It pushes fear: someone might be in his account. That's a real worry, so it feels urgent. The last two chunks are pixelplay.com, the real owner. And it sends him to the app himself, with nothing to tap.",
  "/audio/wren/m19-ext-s1-prize.mp3":
    "[warm] It pushes greed: a prize for the whole team, if he pays first. That's the oldest scam there is. The last two chunks are streambox-teamprize.net, a name a stranger made up. The real StreamBox is streambox.com.",
  "/audio/wren/m19-ext-s1-summary.mp3":
    "[warm] No fear, no prize and no clock. It just says how things are. The last two chunks are snugvault.com, the real owner. Real, and calm.",
  "/audio/wren/m19-ext-s1-solved.mp3":
    "[warm] Inbox filed. Two fakes pushed hard, and one fake felt calm, because recon made it personal. The address told you who sent each one. Stop the lure, and the chain breaks at stage two.",

  // Stage 2, stack the layers (verdict): every piece of feedback, then the closing line
  "/audio/wren/m19-ext-s2-yes.mp3":
    "[warm] Right. Now, why?",
  "/audio/wren/m19-ext-s2-phished-no.mp3":
    "[warm] Not quite. His password is already gone. Which layer is still standing?",
  "/audio/wren/m19-ext-s2-phished-1.mp3":
    "[warm] Backups save his files if they're lost. They don't stop a login.",
  "/audio/wren/m19-ext-s2-phished-2.mp3":
    "[warm] It doesn't change the password at all. It adds a second check.",
  "/audio/wren/m19-ext-s2-phished-3.mp3":
    "[warm] Right. The stranger has the password, but not the code. The login fails.",
  "/audio/wren/m19-ext-s2-phished-4.mp3":
    "[warm] A small footprint starves recon. It can't hide a password he's already typed in.",
  "/audio/wren/m19-ext-s2-reused-no.mp3":
    "[warm] Not quite. Think about why one leak became two problems.",
  "/audio/wren/m19-ext-s2-reused-1.mp3":
    "[warm] Right. Different passwords keep a leak small. The quiz password opens the quiz site, and nothing else.",
  "/audio/wren/m19-ext-s2-reused-2.mp3":
    "[warm] Updates close holes in apps. They don't touch her passwords.",
  "/audio/wren/m19-ext-s2-reused-3.mp3":
    "[warm] Not here. The leak was a password, and the danger is her email.",
  "/audio/wren/m19-ext-s2-reused-4.mp3":
    "[warm] Any site can leak. That's why her other passwords must be different.",
  "/audio/wren/m19-ext-s2-locked-no.mp3":
    "[warm] Not quite. Nobody signed in this time. The files themselves are stuck.",
  "/audio/wren/m19-ext-s2-locked-1.mp3":
    "[warm] Two-step guards a login. It can't unlock files that are already locked.",
  "/audio/wren/m19-ext-s2-locked-2.mp3":
    "[warm] A password can't undo a locked file. A copy somewhere else can.",
  "/audio/wren/m19-ext-s2-locked-3.mp3":
    "[warm] They don't. Without a copy, the videos could be gone.",
  "/audio/wren/m19-ext-s2-locked-4.mp3":
    "[warm] Right. Even a disaster isn't the end. Restore the copy, and the season's back.",
  "/audio/wren/m19-ext-s2-update-no.mp3":
    "[warm] Not quite. The fix already exists. What's missing?",
  "/audio/wren/m19-ext-s2-update-1.mp3":
    "[warm] Backups save copies. They don't close a hole.",
  "/audio/wren/m19-ext-s2-update-2.mp3":
    "[warm] Right. Once a hole is known, crooks look for it. The update shuts it.",
  "/audio/wren/m19-ext-s2-update-3.mp3":
    "[warm] Two-step guards his login, not the app itself.",
  "/audio/wren/m19-ext-s2-update-4.mp3":
    "[warm] The opposite. Known holes in old apps are exactly what crooks look for.",
  "/audio/wren/m19-ext-s2-solved.mp3":
    "[warm] Four slips, four layers: two-step, a different password for every site, a backup and an update. None of them is perfect alone. Stacked, no single slip is fatal.",

  // Stage 3, take command (response): every piece of feedback, then the closing line
  "/audio/wren/m19-ext-s3-stage-1.mp3":
    "[warm] He treats it as an early warning, and waits. The links keep going out. Recon is quiet research. Messages he never sent mean someone is already in. Try this step again.",
  "/audio/wren/m19-ext-s3-stage-2.mp3":
    "[warm] He sees it for what it is. Someone is in, and using him to reach the team. Right. Messages he never sent mean spread, and spread rewards speed.",
  "/audio/wren/m19-ext-s3-stage-3.mp3":
    "[warm] He looks for bait in his own inbox. Meanwhile, his account keeps sending. The bait isn't aimed at him. It's coming from him, so someone is already in. Try this step again.",
  "/audio/wren/m19-ext-s3-stage-4.mp3":
    "[warm] He checks his files, and they're fine. The links keep going out. Harvest is taking. This is his account reaching others. That's spread. Try this step again.",
  "/audio/wren/m19-ext-s3-contain-1.mp3":
    "[warm] Overnight, the link reaches two more team chats. Waiting lets it roll through his contacts. Contain it first. Try this step again.",
  "/audio/wren/m19-ext-s3-contain-2.mp3":
    "[warm] The app's gone from his phone, but the stranger is still in the account. Deleting the app doesn't throw anyone out. Logging out everywhere does. Try this step again.",
  "/audio/wren/m19-ext-s3-contain-3.mp3":
    "[warm] Every session ends, the stranger's too. The links stop. Right. Contain it first, and stop the bleeding.",
  "/audio/wren/m19-ext-s3-contain-4.mp3":
    "[warm] He changes things in a panic, and locks himself out. Panic causes mistakes. Take it in order. Try this step again.",
  "/audio/wren/m19-ext-s3-tell-1.mp3":
    "[warm] His mum comes straight over. Now he isn't handling it alone. Right. A real incident is never handled alone.",
  "/audio/wren/m19-ext-s3-tell-2.mp3":
    "[warm] He gets halfway, then gets stuck, with nobody to ask. Hiding it means no help. Tell a trusted adult. Try this step again.",
  "/audio/wren/m19-ext-s3-tell-3.mp3":
    "[warm] The stranger may still have his password, and nobody knows. Contained isn't fixed. Next, tell an adult. Try this step again.",
  "/audio/wren/m19-ext-s3-tell-4.mp3":
    "[warm] Now he's the one breaking rules, and the account still isn't safe. Getting even isn't in the plan. Telling a trusted adult is. Try this step again.",
  "/audio/wren/m19-ext-s3-recover-1.mp3":
    "[warm] The old password might be the very one that leaked. A leaked password is no lock at all. Make a new, unique one. Try this step again.",
  "/audio/wren/m19-ext-s3-recover-2.mp3":
    "[warm] Now one leak would open two accounts. Reusing it spreads the risk. Every site gets its own. Try this step again.",
  "/audio/wren/m19-ext-s3-recover-3.mp3":
    "[warm] The stranger's password still works. They're back by teatime. Nothing changed means nothing fixed. Recover properly. Try this step again.",
  "/audio/wren/m19-ext-s3-recover-4.mp3":
    "[warm] The account is his again, with a second lock this time. Right. Change it from a device you trust, then add a layer, so one stolen password can't do this again.",
  "/audio/wren/m19-ext-s3-report-1.mp3":
    "[warm] The scam link goes round one more time, from him. Sharing the link spreads it. Report it instead. Try this step again.",
  "/audio/wren/m19-ext-s3-report-2.mp3":
    "[warm] The platform can trace the scam, and protect the others it hit. Right. Reporting it helps the platform stop the campaign reaching anyone else.",
  "/audio/wren/m19-ext-s3-report-3.mp3":
    "[warm] The campaign moves on to the next team. His account is fixed, but the campaign isn't. Report it. Try this step again.",
  "/audio/wren/m19-ext-s3-report-4.mp3":
    "[warm] The scammer learns which account noticed. Never answer back. Report it, and let the platform act. Try this step again.",
  "/audio/wren/m19-ext-s3-solved.mp3":
    "[warm] Command complete. He read the stage, contained it, told an adult, recovered with two-step on, and reported it. Calm, in order, and never alone.",

  // The agent debrief: each question, then the reason for every option
  "/audio/wren/m19-ext-q1.mp3":
    "[warm] Why does stopping the lure stop the whole campaign, not just one message?",
  "/audio/wren/m19-ext-q1-1.mp3":
    "[warm] Some don't. But without the lure, the next stage has nothing to stand on. Have another go.",
  "/audio/wren/m19-ext-q1-2.mp3":
    "[warm] Right. No lure means no access, and no access means nothing to harvest or spread.",
  "/audio/wren/m19-ext-q1-3.mp3":
    "[warm] Every stage is wrong. The lure matters because the rest depend on it. Have another go.",
  "/audio/wren/m19-ext-q1-4.mp3":
    "[warm] Filing deletes nothing. It's the broken link that stops them. Have another go.",

  "/audio/wren/m19-ext-q2.mp3":
    "[warm] The fake coach message was calm, and it knew real names. Why was that more dangerous, not less?",
  "/audio/wren/m19-ext-q2-1.mp3":
    "[warm] Right. Real names and real times feel safe. That's why the address decides.",
  "/audio/wren/m19-ext-q2-2.mp3":
    "[warm] Plenty of calm messages are real. This one was fake, and the address showed it. Have another go.",
  "/audio/wren/m19-ext-q2-3.mp3":
    "[warm] The day means nothing. The real names are what made it dangerous. Have another go.",
  "/audio/wren/m19-ext-q2-4.mp3":
    "[warm] They do. That's what made the fake one believable. Have another go.",

  "/audio/wren/m19-ext-q3.mp3":
    "[warm] With two-step on, a stolen password still can't get into Kai's account. What does that show?",
  "/audio/wren/m19-ext-q3-1.mp3":
    "[warm] Long or not, it was stolen. Something else held the door. Have another go.",
  "/audio/wren/m19-ext-q3-2.mp3":
    "[warm] They don't. The second lock is what stopped it. Have another go.",
  "/audio/wren/m19-ext-q3-3.mp3":
    "[warm] They can. The code from his phone is what they didn't have. Have another go.",
  "/audio/wren/m19-ext-q3-4.mp3":
    "[warm] Right. The password layer failed, and two-step caught it. No single slip is fatal.",

  "/audio/wren/m19-ext-q4.mp3":
    "[warm] Why did logging out everywhere have to come before anything else?",
  "/audio/wren/m19-ext-q4-1.mp3":
    "[warm] The messages stay sent. Logging out stops new ones. Have another go.",
  "/audio/wren/m19-ext-q4-2.mp3":
    "[warm] An adult can help at any time. Containing it first just stops the spread. Have another go.",
  "/audio/wren/m19-ext-q4-3.mp3":
    "[warm] Right. Spread is a race. Contain it first, and the fewest friends get pulled in.",
  "/audio/wren/m19-ext-q4-4.mp3":
    "[warm] It doesn't change anything. It throws everyone out, the stranger too. Have another go.",

  "/audio/wren/m19-ext-q5.mp3":
    "[warm] The links had already stopped. Why did Tom still tell a trusted adult?",
  "/audio/wren/m19-ext-q5-1.mp3":
    "[warm] Right. Contained isn't finished. An adult helps him recover, and makes sure it's reported.",
  "/audio/wren/m19-ext-q5-2.mp3":
    "[warm] Not always. But a real incident is never handled alone. Have another go.",
  "/audio/wren/m19-ext-q5-3.mp3":
    "[warm] There's a real reason. An adult helps with the recovery and the report. Have another go.",
  "/audio/wren/m19-ext-q5-4.mp3":
    "[warm] It doesn't. It gets him help to make it safe again. Have another go.",
};
