/**
 * WREN's spoken scripts for the Case 001 extension ("The Copycat"),
 * separate from the on-screen text in app/explorers/extensions/case01.ts.
 * Same standard as mission01.mjs: one [tag] at the start by role, complete
 * sentences, and the SAME words as the screen
 * (scripts/check-wren-screen-sync.mjs 01ext).
 *
 * Every piece of answer feedback and each debrief question is spoken too
 * (UAT 2026-12-28). Those lines are built from the content by
 * app/explorers/extensions/voice.ts, and content.test.ts checks every one
 * here word for word, and that its clip is recorded. check-wren-screen-sync
 * lists the ones made of two on-screen parts (a feeling note plus an address
 * note, an outcome plus its why) as differing: the test is the check for those.
 *
 * Record: node --env-file=.env.local scripts/generate-explorers-wren-mission.mjs 01ext --takes 3
 * (add --only <clip> or --skip <clip,clip> to leave signed-off clips alone)
 */
export const mission01extVoiceScripts = {
  "/audio/wren/m01-ext-briefing.mp3":
    "[warm] Welcome back, Agent. You closed the Phishing case, but someone has copied PHANTOM HOOK's playbook. This copycat is calmer, and cleverer. Their fakes don't always shout, and some real messages do. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",

  "/audio/wren/m01-ext-s1.mp3":
    "[warm] Here's the copycat's trick. Some real messages feel scary, and some fakes feel calm. So the feeling alone won't settle it. Open each message, notice the feeling, then check the address. File it in the box that fits both.",

  "/audio/wren/m01-ext-s2.mp3":
    "[warm] Now for the sneaky addresses. For each one, decide if it's really the brand, then pick the reason why. Use the rule. Find the first single slash, and read the two chunks just before it.",

  "/audio/wren/m01-ext-s3.mp3":
    "[warm] Last stage, Agent. Your friend Leo has forwarded you the copycat's message, and he has already tapped it. Help him put things right. The order matters, so think about what comes first.",

  "/audio/wren/m01-ext-debrief.mp3":
    "[proud] That's the copycat stopped, Agent. You proved a feeling is a clue to check, not the answer. You read addresses built to fool you. And you helped a friend fix things in the right order. Extension done.",

  // Stage 1, the mixed inbox: filed right (per message), the hints, the closing line
  "/audio/wren/m01-ext-s1-signin.mp3":
    "[warm] It pushes fear: someone else might be in your account. That's a strong feeling, so it feels urgent. The last two chunks are pixelplay.com, the real owner. It's real, and it tells you to open the app yourself, with no link to tap.",
  "/audio/wren/m01-ext-s1-hint-both-urgent.mp3":
    "[warm] Look at the feeling again. Something in this message is pushing you: fear, greed or rush. The feeling can't settle real or fake. Check the address, and read its last two chunks.",
  "/audio/wren/m01-ext-s1-hint-feeling-urgent.mp3":
    "[warm] Look at the feeling again. Something in this message is pushing you: fear, greed or rush. You got real or fake right.",
  "/audio/wren/m01-ext-s1-hint-address.mp3":
    "[warm] You got the feeling right. The feeling can't settle real or fake. Check the address, and read its last two chunks.",
  "/audio/wren/m01-ext-s1-summary.mp3":
    "[warm] Nothing here scares you, tempts you or rushes you. It's calm on purpose, so you relax. The last two chunks are account-notice.com, a stranger. pixelplay is only a room in the middle. Calm, but fake.",
  "/audio/wren/m01-ext-s1-hint-both-calm.mp3":
    "[warm] Look at the feeling again. Is anything here really scaring you, tempting you or rushing you? The feeling can't settle real or fake. Check the address, and read its last two chunks.",
  "/audio/wren/m01-ext-s1-hint-feeling-calm.mp3":
    "[warm] Look at the feeling again. Is anything here really scaring you, tempting you or rushing you? You got real or fake right.",
  "/audio/wren/m01-ext-s1-gems.mp3":
    "[warm] It pushes greed, with a big free prize, and rush, with a 30-minute clock. The owner is pixelplay-gems.com, a name a stranger made up. The real one is simply pixelplay.com.",
  "/audio/wren/m01-ext-s1-receipt.mp3":
    "[warm] No clock, no threat and no prize. It's a calm message. The last two chunks are streamnow.com, the real owner. Calm, and real.",
  "/audio/wren/m01-ext-s1-giftcard.mp3":
    "[warm] It pushes fear: someone may have spent your gift card. That jolt is your signal to slow down and check. The last two chunks are gamehub.com, and mail is just a room inside the real site. It's real, and it sends you to the app, not to a link.",
  "/audio/wren/m01-ext-s1-details.mp3":
    "[warm] It's polite and calm, with no clock at all. The copycat wants you relaxed. The last two chunks are member-update.net, a stranger. streamnow.com is glued on the front to fool you. Calm, but fake.",
  "/audio/wren/m01-ext-s1-solved.mp3":
    "[warm] Inbox sorted. Two real messages felt scary, and two fakes felt calm. The feeling told you to slow down. The address told you who really sent it.",

  // Stage 2, address forensics: question 1 right or wrong, each reason, the closing line
  "/audio/wren/m01-ext-s2-yes-disguise.mp3":
    "[warm] Right. It's a disguise. Now, why?",
  "/audio/wren/m01-ext-s2-no-pixelplay.mp3":
    "[warm] Not quite. Use the rule: find the first single slash and read the two chunks just before it. Is that pixelplay.com?",
  "/audio/wren/m01-ext-s2-swapped-1.mp3":
    "[warm] Yes. It says p, a, l, y, not p, l, a, y. A stranger owns the look-alike pixelpaly.com.",
  "/audio/wren/m01-ext-s2-swapped-2.mp3":
    "[warm] Nothing is glued on here. The owner itself, pixelpaly.com, is spelt wrong.",
  "/audio/wren/m01-ext-s2-swapped-3.mp3":
    "[warm] There are no hyphens in this one. Look closely at the spelling.",
  "/audio/wren/m01-ext-s2-swapped-4.mp3":
    "[warm] After the slash is just login. The trick is in the spelling before it.",
  "/audio/wren/m01-ext-s2-glued-1.mp3":
    "[warm] pixelplay is spelt right here. The trick is where it sits.",
  "/audio/wren/m01-ext-s2-glued-2.mp3":
    "[warm] Yes. pixelplay.com is glued on the front. The owner is verify.net, a stranger.",
  "/audio/wren/m01-ext-s2-glued-3.mp3":
    "[warm] There are no hyphens in this one. Look at what comes just before the slash.",
  "/audio/wren/m01-ext-s2-glued-4.mp3":
    "[warm] After the slash is just account. The brand is at the front, not after the slash.",
  "/audio/wren/m01-ext-s2-joined-1.mp3":
    "[warm] Every letter of pixelplay is right. Look at what's joined on after it.",
  "/audio/wren/m01-ext-s2-joined-2.mp3":
    "[warm] Nothing sits in front of the owner here. The owner is the whole hyphenated name.",
  "/audio/wren/m01-ext-s2-joined-3.mp3":
    "[warm] Yes. Hyphens join pixelplay to extra words, which makes a brand new name. A stranger owns it.",
  "/audio/wren/m01-ext-s2-joined-4.mp3":
    "[warm] After the slash is just reset. The trick is the hyphens before it.",
  "/audio/wren/m01-ext-s2-no-gamehub.mp3":
    "[warm] Not quite. Use the rule: find the first single slash and read the two chunks just before it. Is that gamehub.com?",
  "/audio/wren/m01-ext-s2-after-1.mp3":
    "[warm] gamehub is spelt right. The trick is that it comes after the slash.",
  "/audio/wren/m01-ext-s2-after-2.mp3":
    "[warm] The brand isn't in front of the owner here. It's after the slash.",
  "/audio/wren/m01-ext-s2-after-3.mp3":
    "[warm] There are no hyphens in this one. Look at where gamehub.com sits.",
  "/audio/wren/m01-ext-s2-after-4.mp3":
    "[warm] Yes. gamehub.com only appears after the first slash, where anyone can put anything. The owner is safelogin.net.",
  "/audio/wren/m01-ext-s2-yes-pixelplay.mp3":
    "[warm] Right. It really is PixelPlay. Now, why?",
  "/audio/wren/m01-ext-s2-scarypath-1.mp3":
    "[warm] Yes. That's the owner, whatever the words around it say.",
  "/audio/wren/m01-ext-s2-scarypath-2.mp3":
    "[warm] So do plenty of fakes. What matters is where pixelplay sits: right before the first slash.",
  "/audio/wren/m01-ext-s2-scarypath-3.mp3":
    "[warm] Anyone can put help at the front. The front is only decoration.",
  "/audio/wren/m01-ext-s2-scarypath-4.mp3":
    "[warm] After the slash, anything goes. Here the words even sound pushy. Only the owner counts.",
  "/audio/wren/m01-ext-s2-yes-gamehub.mp3":
    "[warm] Right. It really is GameHub. Now, why?",
  "/audio/wren/m01-ext-s2-pathlookalike-1.mp3":
    "[warm] Yes. The owner is gamehub.com. The bit that looks like an address comes after the slash, so it's only a page name.",
  "/audio/wren/m01-ext-s2-pathlookalike-2.mp3":
    "[warm] Counting the brand name proves nothing, because fakes repeat it too. Only the owner counts.",
  "/audio/wren/m01-ext-s2-pathlookalike-3.mp3":
    "[warm] Looks don't decide it. The rule does: the two chunks before the first slash are gamehub.com.",
  "/audio/wren/m01-ext-s2-pathlookalike-4.mp3":
    "[warm] Words after the slash never decide the owner, good or bad.",
  "/audio/wren/m01-ext-s2-solved.mp3":
    "[warm] Six addresses, six owners found. Swapped letters, a glued-on name, joined-up words and a brand after the slash: the rule caught every one.",

  // Stage 3, the response: what happens and why for every option, the closing line
  "/audio/wren/m01-ext-s3-first-1.mp3":
    "[warm] Leo opens the PixelPlay app himself and changes his password. The one the copycat stole stops working. Right. The stolen password works until it's changed, so locking the door comes first.",
  "/audio/wren/m01-ext-s3-first-2.mp3":
    "[warm] While Leo is reporting it, the copycat signs in with his old password and starts looking around. Reporting matters, but not first. The stolen password still works, so change it before anything else. Try this step again.",
  "/audio/wren/m01-ext-s3-first-3.mp3":
    "[warm] The same fake page opens and asks for his password again. Now the copycat knows he's an easy catch. Never go back to the fake page. Go to the real app yourself. Try this step again.",
  "/audio/wren/m01-ext-s3-first-4.mp3":
    "[warm] That evening Leo can't sign in. The copycat has changed his password and his email address. Waiting gives the copycat time. Speed is everything here. Try this step again.",
  "/audio/wren/m01-ext-s3-lock-1.mp3":
    "[warm] Now a password on its own isn't enough. The copycat would need Leo's phone too. Yes. Two-step is a second lock, so a stolen password alone can't get in.",
  "/audio/wren/m01-ext-s3-lock-2.mp3":
    "[warm] The copycat still has the old password, so the door is open again. The old password is the stolen one. Never go back to it. Try this step again.",
  "/audio/wren/m01-ext-s3-lock-3.mp3":
    "[warm] He types his brand new password into the fake page. Now the copycat has that one too. The link in the message is the trap. Only use the real app. Try this step again.",
  "/audio/wren/m01-ext-s3-lock-4.mp3":
    "[warm] His history is gone, but the copycat's copy of his password isn't. Clearing history hides nothing from the copycat. A second lock does. Try this step again.",
  "/audio/wren/m01-ext-s3-reused-1.mp3":
    "[warm] Leo changes it on GameHub and picks one he has never used anywhere else. Right. A reused password lets the copycat try it everywhere. Each account needs its own.",
  "/audio/wren/m01-ext-s3-reused-2.mp3":
    "[warm] The copycat tries Leo's old password on GameHub. It works. Scammers try a stolen password everywhere. Change it anywhere you used it. Try this step again.",
  "/audio/wren/m01-ext-s3-reused-3.mp3":
    "[warm] Now one password opens both accounts again. One more slip, and both are gone. Sharing one password means one leak opens everything. Use a different one. Try this step again.",
  "/audio/wren/m01-ext-s3-reused-4.mp3":
    "[warm] He loses everything on GameHub, and he didn't need to. There's no need to lose the account. Changing the password locks the copycat out. Try this step again.",
  "/audio/wren/m01-ext-s3-report-1.mp3":
    "[warm] The message is reported, so it can be taken down before it catches the next person. Yes. Reporting protects everyone after you. Deleting comes after.",
  "/audio/wren/m01-ext-s3-report-2.mp3":
    "[warm] Two friends tap the link before they read Leo's warning. Forwarding spreads the live bait. Warn people in your own words, and report the message. Try this step again.",
  "/audio/wren/m01-ext-s3-report-3.mp3":
    "[warm] It's gone from your phone, but it's still out there, catching other people. Deleting only cleans your inbox. Reporting gets it taken down. Try this step again.",
  "/audio/wren/m01-ext-s3-report-4.mp3":
    "[warm] The copycat now knows someone reads this inbox, so more fakes arrive. Never reply. A reply tells them someone is reading. Try this step again.",
  "/audio/wren/m01-ext-s3-tell-1.mp3":
    "[warm] Leo tells his mum. She helps him check his other accounts, and he feels much better. Right. The copycat is the one to blame. A trusted adult helps you check that everything is safe.",
  "/audio/wren/m01-ext-s3-tell-2.mp3":
    "[warm] Leo says nothing. A week later, an old account he forgot about gets broken into. Keeping it secret only helps the copycat. Telling someone you trust gets you help. Try this step again.",
  "/audio/wren/m01-ext-s3-tell-3.mp3":
    "[warm] Leo feels worse, and the next time something goes wrong, he hides it. Blame makes people hide their slips. The copycat is to blame, not Leo. Try this step again.",
  "/audio/wren/m01-ext-s3-tell-4.mp3":
    "[warm] Leo's old account, with all his things, is left for the copycat. There's no need to start again. The account is safe now, and a trusted adult can help check. Try this step again.",
  "/audio/wren/m01-ext-s3-solved.mp3":
    "[warm] Leo's safe. Change it, lock it, fix the reused password, report it, and tell a trusted adult. In that order, the copycat gets nothing.",

  // The agent debrief: each question, then the reason for every option
  "/audio/wren/m01-ext-q1.mp3":
    "[warm] A message makes you feel a sudden jolt of worry. What should that feeling make you do?",
  "/audio/wren/m01-ext-q1-1.mp3":
    "[warm] Not quite. Real messages, like a new sign-in alert, can feel worrying too. The address settles it. Have another go.",
  "/audio/wren/m01-ext-q1-2.mp3":
    "[warm] Right. The feeling is your signal to stop and check. On its own, it doesn't prove real or fake.",
  "/audio/wren/m01-ext-q1-3.mp3":
    "[warm] That's exactly what a scammer wants. Slow down first. Have another go.",
  "/audio/wren/m01-ext-q1-4.mp3":
    "[warm] Tapping is how the trap springs. Use the feeling as your cue to check. Have another go.",
  "/audio/wren/m01-ext-q2.mp3":
    "[warm] A message is calm and friendly, with no countdown at all. What does that tell you?",
  "/audio/wren/m01-ext-q2-1.mp3":
    "[warm] The copycat proved they don't. A calm fake is built to make you relax. Have another go.",
  "/audio/wren/m01-ext-q2-2.mp3":
    "[warm] Plenty of real messages are calm, like a receipt. Calm doesn't mean fake. Have another go.",
  "/audio/wren/m01-ext-q2-3.mp3":
    "[warm] Right. The copycat's fakes were calm on purpose. Only the address tells you who sent it.",
  "/audio/wren/m01-ext-q2-4.mp3":
    "[warm] Names are easy to get hold of. Check who owns the address. Have another go.",
  "/audio/wren/m01-ext-q3.mp3":
    "[warm] Which of these addresses is really owned by GameHub?",
  "/audio/wren/m01-ext-q3-1.mp3":
    "[warm] Right. The two chunks before the first slash are gamehub.com, and prizes is just a room inside.",
  "/audio/wren/m01-ext-q3-2.mp3":
    "[warm] The two chunks before the slash are prizes-now.net. gamehub.com is glued on the front. Have another go.",
  "/audio/wren/m01-ext-q3-3.mp3":
    "[warm] Hyphens make a new name. gamehub-prizes.com isn't gamehub.com. Have another go.",
  "/audio/wren/m01-ext-q3-4.mp3":
    "[warm] gamehub.com is only after the first slash. The owner is prizesnow.net. Have another go.",
  "/audio/wren/m01-ext-q4.mp3":
    "[warm] Why isn't this address owned by PixelPlay?",
  "/audio/wren/m01-ext-q4-1.mp3":
    "[warm] What comes after the slash never decides the owner. Have another go.",
  "/audio/wren/m01-ext-q4-2.mp3":
    "[warm] Real addresses don't need www. Read the two chunks before the first slash. Have another go.",
  "/audio/wren/m01-ext-q4-3.mp3":
    "[warm] The name is there, but joined to other words. The owner is pixelplay-login-help.com, not pixelplay.com. Have another go.",
  "/audio/wren/m01-ext-q4-4.mp3":
    "[warm] Right. The owner is the whole name, pixelplay-login-help.com, and a stranger owns it.",
  "/audio/wren/m01-ext-q5.mp3":
    "[warm] Why did Leo change his password before reporting the message?",
  "/audio/wren/m01-ext-q5-1.mp3":
    "[warm] Reporting matters a lot, because it protects the next person. It just comes after the account is locked. Have another go.",
  "/audio/wren/m01-ext-q5-2.mp3":
    "[warm] Right. Lock the door first, then report the message so it can't catch anyone else.",
  "/audio/wren/m01-ext-q5-3.mp3":
    "[warm] They don't. The order is about stopping the stolen password working, fast. Have another go.",
  "/audio/wren/m01-ext-q5-4.mp3":
    "[warm] It doesn't. It locks the copycat out, and the message still needs reporting. Have another go.",
};
