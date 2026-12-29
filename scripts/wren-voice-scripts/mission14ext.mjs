/**
 * WREN's spoken scripts for the Case 14 extension ("Unwrapped"),
 * separate from the on-screen text in app/explorers/extensions/case14.ts.
 * Same standard as mission01ext.mjs: one [tag] at the start by role, complete
 * sentences, and the SAME words as the screen. Every piece of answer feedback
 * and each debrief question is spoken too; those lines are built from the
 * content by app/explorers/extensions/voice.ts, and content.test.ts checks
 * every one here word for word, and that its clip is recorded.
 *
 * Record: node --env-file=.env.local scripts/generate-explorers-wren-mission.mjs 14ext --takes 1 --no-retake
 * (add --only <clip> or --skip <clip,clip> to leave signed-off clips alone)
 */
export const mission14extVoiceScripts = {
  "/audio/wren/m14-ext-briefing.mp3":
    "[warm] Welcome back, Agent. You closed Trojan, but GHOSTWRITER is wrapping presents again, and Noah's new tablet is full of them. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",
  "/audio/wren/m14-ext-s1.mp3":
    "[warm] Two apps want to move into Noah's new tablet. Read the powers each one asks for. Tap every power that app never needs to do its job.",
  "/audio/wren/m14-ext-s2.mp3":
    "[warm] Now the downloads. Every address here claims to come from a company Noah trusts. Is it really them, or a disguise? Then pick the reason why.",
  "/audio/wren/m14-ext-s3.mp3":
    "[warm] Last stage, Agent. Noah has found a forum post offering a free installer, and he's already downloaded it. He's forwarded the post to you. Help him, one step at a time.",
  "/audio/wren/m14-ext-debrief.mp3":
    "[proud] Horse stopped at the gate, Agent. You read the powers, checked every address, and helped Noah keep the wrapping shut. GHOSTWRITER writes a lovely label, but you read underneath. Extension done.",

  // Stage 1, read the powers (spot): every piece of feedback, then the closing line
  "/audio/wren/m14-ext-s1-photos.mp3":
    "[warm] That's the whole job. A sticker maker needs your photos.",
  "/audio/wren/m14-ext-s1-contacts.mp3":
    "[warm] Stickers don't need your friends. That's a grab.",
  "/audio/wren/m14-ext-s1-mic.mp3":
    "[warm] An always-on microphone in a sticker maker? That never adds up.",
  "/audio/wren/m14-ext-s1-save.mp3":
    "[warm] Saving what you make is part of the job. That power fits.",
  "/audio/wren/m14-ext-s1-messages.mp3":
    "[warm] Reading and sending messages has nothing to do with stickers. A worker with that power can speak as Noah.",
  "/audio/wren/m14-ext-s1-sticker-done.mp3":
    "[warm] Three powers a sticker maker never needs: contacts, the microphone and messages. And it came from the official store. Even store apps can ask for too much, so read every power. Now the second app.",
  "/audio/wren/m14-ext-s1-record.mp3":
    "[warm] A voice notes app has to hear you. While you record, that power fits the job.",
  "/audio/wren/m14-ext-s1-everyone.mp3":
    "[warm] A list of your friends doesn't help anyone record a note. It's a grab.",
  "/audio/wren/m14-ext-s1-keep.mp3":
    "[warm] Recordings need somewhere to live. That's part of the job.",
  "/audio/wren/m14-ext-s1-where.mp3":
    "[warm] Notes don't need to know where Noah is. A power the app can't use is a warning.",
  "/audio/wren/m14-ext-s1-remind.mp3":
    "[warm] Reminding you is something this app says it does. That power matches.",
  "/audio/wren/m14-ext-s1-screen.mp3":
    "[warm] Your whole screen, every app and every message. No notes app needs that. It's the biggest power on the list.",
  "/audio/wren/m14-ext-s1-solved.mp3":
    "[warm] Three more powers it never needs: contacts, location and the whole screen. But the microphone was fine here. The question is always the same. Does this power match what the app does?",

  // Stage 2, where it comes from (forensics): every piece of feedback, then the closing line
  "/audio/wren/m14-ext-s2-yes-disguise.mp3":
    "[warm] Right. It's a disguise. Now, why?",
  "/audio/wren/m14-ext-s2-no-gamehub.mp3":
    "[warm] Not quite. Use the rule: find the first single slash and read the two chunks just before it. Is that gamehub.com?",
  "/audio/wren/m14-ext-s2-premium-1.mp3":
    "[warm] After the slash is just a page name. Anyone can call a page installer.",
  "/audio/wren/m14-ext-s2-premium-2.mp3":
    "[warm] Right. gamehub-premium-free.net is a new name, owned by a stranger. The free premium is the wrapping.",
  "/audio/wren/m14-ext-s2-premium-3.mp3":
    "[warm] Plenty of fakes have the brand's name in them. Where it sits is what counts.",
  "/audio/wren/m14-ext-s2-premium-4.mp3":
    "[warm] Free premium is the wrapping. The address says who's really handing it over.",
  "/audio/wren/m14-ext-s2-yes-pixelplay.mp3":
    "[warm] Right. It really is PixelPlay. Now, why?",
  "/audio/wren/m14-ext-s2-no-pixelplay.mp3":
    "[warm] Not quite. Use the rule: find the first single slash and read the two chunks just before it. Is that pixelplay.com?",
  "/audio/wren/m14-ext-s2-update-1.mp3":
    "[warm] Anyone can put updates at the front. The owner is what counts.",
  "/audio/wren/m14-ext-s2-update-2.mp3":
    "[warm] Short fakes exist too. Read the owner, not the length.",
  "/audio/wren/m14-ext-s2-update-3.mp3":
    "[warm] Real updates come through the tablet's own updater, or the company's own site. Read the owner.",
  "/audio/wren/m14-ext-s2-update-4.mp3":
    "[warm] Right. Whatever sits in front, the owner is pixelplay.com. It really is PixelPlay.",
  "/audio/wren/m14-ext-s2-patch-1.mp3":
    "[warm] Right. The last two chunks before the first slash are patch-desk.net, a stranger. pixelplay.com is just a costume.",
  "/audio/wren/m14-ext-s2-patch-2.mp3":
    "[warm] It's in it, but not at the end. The owner is the two chunks just before the slash.",
  "/audio/wren/m14-ext-s2-patch-3.mp3":
    "[warm] What comes after the slash never decides anything. Look before it.",
  "/audio/wren/m14-ext-s2-patch-4.mp3":
    "[warm] They can, from the company's own site. This just isn't PixelPlay's site.",
  "/audio/wren/m14-ext-s2-unlock-1.mp3":
    "[warm] After the first slash, anyone can write anything. It's only a page name there.",
  "/audio/wren/m14-ext-s2-unlock-2.mp3":
    "[warm] Every letter is right. The trick is where gamehub.com sits.",
  "/audio/wren/m14-ext-s2-unlock-3.mp3":
    "[warm] Right. The owner is unlock-giftbox.net, a stranger. gamehub.com is just a page name after the slash.",
  "/audio/wren/m14-ext-s2-unlock-4.mp3":
    "[warm] Words at the end never decide the owner. Look before the first slash.",
  "/audio/wren/m14-ext-s2-yes-gamehub.mp3":
    "[warm] Right. It really is GameHub. Now, why?",
  "/audio/wren/m14-ext-s2-downloads-1.mp3":
    "[warm] Anyone can write downloads at the front. Read the owner.",
  "/audio/wren/m14-ext-s2-downloads-2.mp3":
    "[warm] Right. Whatever comes in front, the owner is gamehub.com. It really is GameHub.",
  "/audio/wren/m14-ext-s2-downloads-3.mp3":
    "[warm] Traps don't always say free. The address says who owns it.",
  "/audio/wren/m14-ext-s2-downloads-4.mp3":
    "[warm] They don't. The front can be anything. The owner is what counts.",
  "/audio/wren/m14-ext-s2-solved.mp3":
    "[warm] Five addresses read. Two really were PixelPlay and GameHub, and three were wrapping. Free premium, a patch, an unlock: the offer is the costume. The owner is the truth.",

  // Stage 3, the wrapped horse (response): every piece of feedback, then the closing line
  "/audio/wren/m14-ext-s3-guard-1.mp3":
    "[warm] The guard steps aside, and the installer runs with nobody watching. A minute is all it needs. No real app ever asks you to switch off your protection. Try this step again.",
  "/audio/wren/m14-ext-s3-guard-2.mp3":
    "[warm] It runs. That old tablet still has his accounts on it. There's no safe peek. Running it is the attack, on any tablet. Try this step again.",
  "/audio/wren/m14-ext-s3-guard-3.mp3":
    "[warm] The installer stays shut, and the guard stays on duty. Right. Anything that needs the guard gone is telling you exactly what it is.",
  "/audio/wren/m14-ext-s3-guard-4.mp3":
    "[warm] The poster says yes, of course. The wrapping always says yes. Asking the person who wrapped it proves nothing. Try this step again.",
  "/audio/wren/m14-ext-s3-file-1.mp3":
    "[warm] It's gone. The horse never gets inside the walls. Right. A trap you delete can never be opened by accident.",
  "/audio/wren/m14-ext-s3-file-2.mp3":
    "[warm] Harmless today. Then one bored Saturday, he opens it. A kept trap is still a trap. A bored Saturday is exactly what it was wrapped for. Try this step again.",
  "/audio/wren/m14-ext-s3-file-3.mp3":
    "[warm] The name changes. What's inside doesn't. A label proves nothing, even one he wrote himself. Try this step again.",
  "/audio/wren/m14-ext-s3-file-4.mp3":
    "[warm] Now the horse is on two tablets instead of one. Passing a trap on puts it in someone else's hands. Try this step again.",
  "/audio/wren/m14-ext-s3-post-1.mp3":
    "[warm] His warning carries a live link, and some people tap it. Warn without the link. A warning should never deliver the trap. Try this step again.",
  "/audio/wren/m14-ext-s3-post-2.mp3":
    "[warm] More people download it tonight. One tap on report could have stopped that. Try this step again.",
  "/audio/wren/m14-ext-s3-post-3.mp3":
    "[warm] The stranger ignores it, and the post stays up. Arguing doesn't take it down. Reporting can. Try this step again.",
  "/audio/wren/m14-ext-s3-post-4.mp3":
    "[warm] The forum gets the report, and the post is checked. Then he tells his mum what happened. Right. The report puts it in front of the people who can take it down.",
  "/audio/wren/m14-ext-s3-update-1.mp3":
    "[warm] Every day he waits, the hole stays open, and it's public. A security fix means the hole is already known. Armour can't wait for the weekend. Try this step again.",
  "/audio/wren/m14-ext-s3-update-2.mp3":
    "[warm] The update goes on overnight. By morning, that public hole is plugged. Right. A fix goes on the night it arrives.",
  "/audio/wren/m14-ext-s3-update-3.mp3":
    "[warm] A few things look different, but the hole just sits there. An update changes far less than an attacker would. Try this step again.",
  "/audio/wren/m14-ext-s3-update-4.mp3":
    "[warm] The forum is where the trap came from. Updates come from the tablet's own updater. That's the one to trust. Try this step again.",
  "/audio/wren/m14-ext-s3-solved.mp3":
    "[warm] Horse stopped at the gate. Protection on, file deleted, the post reported with no live link, and tonight's update plugs the hole. A pretty label proves nothing, Agent.",

  // The agent debrief: each question, then the reason for every option
  "/audio/wren/m14-ext-q1.mp3":
    "[warm] The voice notes app could have the microphone, but the sticker maker couldn't. Why?",
  "/audio/wren/m14-ext-q1-1.mp3":
    "[warm] Right. A power is fine when it matches what the app does. Otherwise, it's a grab.",
  "/audio/wren/m14-ext-q1-2.mp3":
    "[warm] Who made it doesn't matter. What it does matters. Have another go.",
  "/audio/wren/m14-ext-q1-3.mp3":
    "[warm] They both came from the official store. Even store apps can ask for too much. Have another go.",
  "/audio/wren/m14-ext-q1-4.mp3":
    "[warm] Both were free. Free or not, the question is what the app does. Have another go.",

  "/audio/wren/m14-ext-q2.mp3":
    "[warm] Why does no real app ask you to switch off your protection?",
  "/audio/wren/m14-ext-q2-1.mp3":
    "[warm] Speed isn't it. A real app has nothing for the guard to catch. Have another go.",
  "/audio/wren/m14-ext-q2-2.mp3":
    "[warm] Protection sees everything. That's why fakes want it gone. Have another go.",
  "/audio/wren/m14-ext-q2-3.mp3":
    "[warm] New tablets have it too. Noah's new one did. Have another go.",
  "/audio/wren/m14-ext-q2-4.mp3":
    "[warm] Right. Only something with a stranger inside needs the guard gone.",

  "/audio/wren/m14-ext-q3.mp3":
    "[warm] The file was never opened. Why delete it instead of keeping it?",
  "/audio/wren/m14-ext-q3-1.mp3":
    "[warm] It can't do anything while it's shut. The risk is someone opening it later. Have another go.",
  "/audio/wren/m14-ext-q3-2.mp3":
    "[warm] Space isn't the problem. A loaded trap is. Have another go.",
  "/audio/wren/m14-ext-q3-3.mp3":
    "[warm] Right. A bored day, one tap, and the horse is in. Deleted traps can't be opened.",
  "/audio/wren/m14-ext-q3-4.mp3":
    "[warm] Deleting only removes it. Reporting is a separate step, and he did both. Have another go.",

  "/audio/wren/m14-ext-q4.mp3":
    "[warm] Why did the security update go on that night, not at the weekend?",
  "/audio/wren/m14-ext-q4-1.mp3":
    "[warm] They work any time. Overnight is just when the tablet isn't busy. Have another go.",
  "/audio/wren/m14-ext-q4-2.mp3":
    "[warm] Right. Once a fix is out, attackers know the hole. Every day you skip it, you're on their list.",
  "/audio/wren/m14-ext-q4-3.mp3":
    "[warm] It's the waiting that matters, not how long it takes. Have another go.",
  "/audio/wren/m14-ext-q4-4.mp3":
    "[warm] The forum had nothing to do with it. The tablet's own updater sent it. Have another go.",

  "/audio/wren/m14-ext-q5.mp3":
    "[warm] Where is the safest place for Noah to get his next app?",
  "/audio/wren/m14-ext-q5-1.mp3":
    "[warm] Thank-yous can be written by anyone, even the stranger himself. Have another go.",
  "/audio/wren/m14-ext-q5-2.mp3":
    "[warm] A brand name proves nothing on its own. Read the owner, every time. Have another go.",
  "/audio/wren/m14-ext-q5-3.mp3":
    "[warm] Friends forward traps too, without knowing. The link still has to be checked. Have another go.",
  "/audio/wren/m14-ext-q5-4.mp3":
    "[warm] Right. Stores scan their shelves. Random links don't. And he still reads the powers.",
};
