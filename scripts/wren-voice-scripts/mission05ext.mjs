/**
 * WREN's spoken scripts for the Case 05 extension ("Storm Surge"),
 * separate from the on-screen text in app/explorers/extensions/case05.ts.
 * Same standard as mission01ext.mjs: one [tag] at the start by role, complete
 * sentences, and the SAME words as the screen. Every piece of answer feedback
 * and each debrief question is spoken too; those lines are built from the
 * content by app/explorers/extensions/voice.ts, and content.test.ts checks
 * every one here word for word, and that its clip is recorded.
 *
 * Record: node --env-file=.env.local scripts/generate-explorers-wren-mission.mjs 05ext --takes 1
 * (add --only <clip> or --skip <clip,clip> to leave signed-off clips alone)
 */
export const mission05extVoiceScripts = {
  "/audio/wren/m05-ext-briefing.mp3":
    "[warm] Welcome back, Agent. You closed Signal Storm, but PHANTOM HOOK has sent a surge. A new flood is hitting Nadia's phone, and some hooks in it know her name. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",

  "/audio/wren/m05-ext-s1.mp3":
    "[warm] Here's Nadia's queue from the last ten minutes. Sort each message by danger, not by noise. Is it a spear written for her, spray sent to everyone, or just noise?",

  "/audio/wren/m05-ext-s2.mp3":
    "[warm] Now peel back the name tags. Each address claims to be someone Nadia trusts. The canteen ones are what a QR code previews when she scans it. Is it really them, or a disguise? Then pick the reason why.",

  "/audio/wren/m05-ext-s3.mp3":
    "[warm] Last stage, Agent. Nadia has forwarded you the spear from the top of her queue, and she's about to sign in. Help her run the drill, one step at a time.",

  "/audio/wren/m05-ext-debrief.mp3":
    "[proud] That's the surge over, Agent. You worked the queue by danger, read every address under its name tag, and ran the drill with Nadia. PHANTOM HOOK's storm is just noise now. Extension done.",

  // Stage 1, work the queue (one pile each): every piece of feedback, then the closing line
  "/audio/wren/m05-ext-s1-trip.mp3":
    "[warm] It knows her name, her year and her teacher, and it wants her login by 6. Someone did homework on her. Spear, top of the queue.",
  "/audio/wren/m05-ext-s1-trip-hint.mp3":
    "[warm] Look again. Was this sent to everyone, or written for one person?",
  "/audio/wren/m05-ext-s1-canteen.mp3":
    "[warm] A clock, a verify site and a sign-in ask, on a poster for the whole school. That's spray. Handle it now.",
  "/audio/wren/m05-ext-s1-canteen-hint.mp3":
    "[warm] Look again. Who is a poster written for, and what does this one want?",
  "/audio/wren/m05-ext-s1-skins.mp3":
    "[warm] Loud and silly, and it asks for nothing real. Log it and move on. Loud isn't the same as dangerous.",
  "/audio/wren/m05-ext-s1-skins-hint.mp3":
    "[warm] Look again. Shouting isn't danger. Does it ask her for anything real?",
  "/audio/wren/m05-ext-s1-netball.mp3":
    "[warm] An ordinary message in the real school app. It asks for nothing. Read it, log it and move on.",
  "/audio/wren/m05-ext-s1-netball-hint.mp3":
    "[warm] Look again. Is there a clock, a strange link or an ask in it at all?",
  "/audio/wren/m05-ext-s1-flagged.mp3":
    "[warm] A borrowed name, a clock and a login ask, sent to every player. Spray. Handle it now.",
  "/audio/wren/m05-ext-s1-flagged-hint.mp3":
    "[warm] Look again. Who was it written for, and what does it want from her?",
  "/audio/wren/m05-ext-s1-photos.mp3":
    "[warm] Her name, her match and her club, then a login ask. It was written for her alone. Spear, top of the queue.",
  "/audio/wren/m05-ext-s1-photos-hint.mp3":
    "[warm] Look again. Could this have gone to anyone, or only to her?",
  "/audio/wren/m05-ext-s1-followers.mp3":
    "[warm] Ordinary app noise. There's nothing to do here.",
  "/audio/wren/m05-ext-s1-followers-hint.mp3":
    "[warm] Look again. Does it ask her for anything?",
  "/audio/wren/m05-ext-s1-parcel.mp3":
    "[warm] A clock, a fee and a strange link, sent to anyone with a phone. Spray. Handle it now.",
  "/audio/wren/m05-ext-s1-parcel-hint.mp3":
    "[warm] Look again. It doesn't know her name, but what is it asking for?",
  "/audio/wren/m05-ext-s1-jess.mp3":
    "[warm] A real friend, having a real chat. Not a threat at all.",
  "/audio/wren/m05-ext-s1-jess-hint.mp3":
    "[warm] Look again. Who sent it, and does it ask for anything?",
  "/audio/wren/m05-ext-s1-solved.mp3":
    "[warm] Nine messages, three piles. Two spears knew who Nadia was, three spray costumes wanted a login or money, and four were just noise. Danger first, never volume.",

  // Stage 2, peel back the name tag (address forensics): every piece of feedback, then the closing line
  "/audio/wren/m05-ext-s2-yes-gamehub.mp3":
    "[warm] Right. It really is GameHub. Now, why?",
  "/audio/wren/m05-ext-s2-no-gamehub.mp3":
    "[warm] Not quite. Use the rule: find the first single slash and read the two chunks just before it. Is that gamehub.com?",
  "/audio/wren/m05-ext-s2-help-1.mp3":
    "[warm] Anyone can claim any name. The address is what settles it.",
  "/audio/wren/m05-ext-s2-help-2.mp3":
    "[warm] Right. Whatever sits in front, the owner is gamehub.com. It really is GameHub.",
  "/audio/wren/m05-ext-s2-help-3.mp3":
    "[warm] Anyone can put help at the front. The front is only decoration.",
  "/audio/wren/m05-ext-s2-help-4.mp3":
    "[warm] Some fakes are short too. Read the owner, not the length.",
  "/audio/wren/m05-ext-s2-yes-disguise.mp3":
    "[warm] Right. It's a disguise. Now, why?",
  "/audio/wren/m05-ext-s2-pasted-1.mp3":
    "[warm] Every letter of gamehub is right. Look at what comes after it, before the slash.",
  "/audio/wren/m05-ext-s2-pasted-2.mp3":
    "[warm] Words after the slash never decide the owner. Look before it.",
  "/audio/wren/m05-ext-s2-pasted-3.mp3":
    "[warm] Right. The two chunks before the first slash are login-fixdesk.net. GameHub's name is just a costume on the front.",
  "/audio/wren/m05-ext-s2-pasted-4.mp3":
    "[warm] Plenty of fakes have the brand's name in them. Where it sits is what counts.",
  "/audio/wren/m05-ext-s2-yes-the-school-canteen.mp3":
    "[warm] Right. It really is the school canteen. Now, why?",
  "/audio/wren/m05-ext-s2-no-the-school-canteen.mp3":
    "[warm] Not quite. Use the rule: find the first single slash and read the two chunks just before it. Is that myschool.com?",
  "/audio/wren/m05-ext-s2-wall-1.mp3":
    "[warm] A sticker can go over any code, even at school. Only the preview tells you where it goes.",
  "/audio/wren/m05-ext-s2-wall-2.mp3":
    "[warm] Words after the slash prove nothing. The owner before it does.",
  "/audio/wren/m05-ext-s2-wall-3.mp3":
    "[warm] Short addresses can be fakes too. Read the owner.",
  "/audio/wren/m05-ext-s2-wall-4.mp3":
    "[warm] Right. The preview shows the school's own website. This square really goes to the canteen.",
  "/audio/wren/m05-ext-s2-sticker-1.mp3":
    "[warm] Right. myschool-canteen-topup.net is a brand new name, owned by a stranger. It could be a sticker stuck over the real square.",
  "/audio/wren/m05-ext-s2-sticker-2.mp3":
    "[warm] After the slash is just a page name. The trick is the hyphens before it.",
  "/audio/wren/m05-ext-s2-sticker-3.mp3":
    "[warm] myschool is spelt right. Look at what's joined on to it.",
  "/audio/wren/m05-ext-s2-sticker-4.mp3":
    "[warm] The real school site does take payments. This just isn't the real school site.",
  "/audio/wren/m05-ext-s2-no-streambox.mp3":
    "[warm] Not quite. Use the rule: find the first single slash and read the two chunks just before it. Is that streambox.com?",
  "/audio/wren/m05-ext-s2-after-1.mp3":
    "[warm] Anyone can put a brand's name after the slash. It's only a page name there.",
  "/audio/wren/m05-ext-s2-after-2.mp3":
    "[warm] Every letter is right. The trick is where streambox.com sits.",
  "/audio/wren/m05-ext-s2-after-3.mp3":
    "[warm] Words at the end never decide the owner. Look before the first slash.",
  "/audio/wren/m05-ext-s2-after-4.mp3":
    "[warm] Right. After the slash, anyone can write anything. The owner is renew-billing.net, a stranger.",
  "/audio/wren/m05-ext-s2-solved.mp3":
    "[warm] Five name tags peeled back. Two were really who they said. Three were costumes: a name pasted in front, hyphens making a new name, and a real name after the slash.",

  // Stage 3, run the drill (helping a friend): every piece of feedback, then the closing line
  "/audio/wren/m05-ext-s3-pause-1.mp3":
    "[warm] Nadia puts her phone down for a moment. The clock keeps ticking, and nothing bad happens. Right. The deadline is there to rush her. The pause is what beats it.",
  "/audio/wren/m05-ext-s3-pause-2.mp3":
    "[warm] The link opens a sign-in page that looks just like the school's. She's one tap from handing over her login. Rushing is exactly what he wants. Pause first. Try this step again.",
  "/audio/wren/m05-ext-s3-pause-3.mp3":
    "[warm] A reply comes straight back. Yes, of course, sign in now. It's him. Replying talks straight to the sender, and he'll happily say yes. Try this step again.",
  "/audio/wren/m05-ext-s3-pause-4.mp3":
    "[warm] Two of her friends tap the link to have a look. Forwarding spreads the hook. Pause, and check it herself. Try this step again.",
  "/audio/wren/m05-ext-s3-address-1.mp3":
    "[warm] It does, so she nearly trusts it. But knowing her makes it a spear, not proof. Personal details can be bought. Check the address against the name instead. Try this step again.",
  "/audio/wren/m05-ext-s3-address-2.mp3":
    "[warm] The logo is perfect, copied from the school's own website. Logos are copy and paste. A logo proves nothing. Try this step again.",
  "/audio/wren/m05-ext-s3-address-3.mp3":
    "[warm] The tag says School Trips Office, but the address is myschool-trips.net, not myschool.com. It's a costume. Right. Anyone can type a name tag. The address is the fingerprint.",
  "/audio/wren/m05-ext-s3-address-4.mp3":
    "[warm] It's spelt perfectly, so she nearly decides it must be real. Good spelling proves nothing. Read the address. Try this step again.",
  "/audio/wren/m05-ext-s3-app-1.mp3":
    "[warm] His link opens his page, not the school's. Checking with it is the trap. Never check a message using its own link. It only goes to his page. Try this step again.",
  "/audio/wren/m05-ext-s3-app-2.mp3":
    "[warm] He sends a friendly reply, and a second link. He'll say anything. Check it somewhere he can't reach. Try this step again.",
  "/audio/wren/m05-ext-s3-app-3.mp3":
    "[warm] The top result is an advert for another look-alike page. Search results can be costumes too. Open the real app herself. Try this step again.",
  "/audio/wren/m05-ext-s3-app-4.mp3":
    "[warm] Nadia opens the school app on her own phone. Her trip form is there, signed and done. Right. If something were really missing, it would show in her real account.",
  "/audio/wren/m05-ext-s3-adult-1.mp3":
    "[warm] She keeps it to herself, and worries about it all evening. She's never in trouble for asking. A trusted adult would much rather she checks. Try this step again.",
  "/audio/wren/m05-ext-s3-adult-2.mp3":
    "[warm] Nadia shows her mum, who helps her report the message and let the school know. Right. A second pair of eyes catches what panic misses.",
  "/audio/wren/m05-ext-s3-adult-3.mp3":
    "[warm] Her login goes straight to PHANTOM HOOK. Just in case is how he wins. The real app already showed her form was done. Try this step again.",
  "/audio/wren/m05-ext-s3-adult-4.mp3":
    "[warm] Another message arrives the next day, knowing even more. Hoping isn't a plan. Say something to someone she trusts. Try this step again.",
  "/audio/wren/m05-ext-s3-file-1.mp3":
    "[warm] Nadia checks her own posts the way PACKRAT would, and scrubs every where and when. Any new file on her will be stale. Right. A file built from her crumbs turns spray into a spear. Starve the nest, and the spear goes blunt.",
  "/audio/wren/m05-ext-s3-file-2.mp3":
    "[warm] She shrugs it off, and leaves every crumb where it is. Three right details is no guess. Someone did homework on her. Try this step again.",
  "/audio/wren/m05-ext-s3-file-3.mp3":
    "[warm] She blames the school, and her own posts stay public. The school didn't share them. Her own public crumbs did, stacked into a file and sold. Try this step again.",
  "/audio/wren/m05-ext-s3-file-4.mp3":
    "[warm] She turns her phone off and on again. Nothing changes. Phones don't hand out details to strangers. Her own public posts did. Try this step again.",
  "/audio/wren/m05-ext-s3-solved.mp3":
    "[warm] Nadia's safe. She paused, checked the address against the name, checked the real app, told an adult and starved the file behind the spear. Two checks and a grown-up beat the whole surge.",

  // The agent debrief: each question, then the reason for every option
  "/audio/wren/m05-ext-q1.mp3":
    "[warm] The parcel text could reach anyone with a phone. Why did the trip form email still go above it in the queue?",
  "/audio/wren/m05-ext-q1-1.mp3":
    "[warm] It did have a link. The difference is who each message was written for. Have another go.",
  "/audio/wren/m05-ext-q1-2.mp3":
    "[warm] The channel doesn't set the order. Danger does. Have another go.",
  "/audio/wren/m05-ext-q1-3.mp3":
    "[warm] Right. Spray is cheap guessing. A spear costs effort, which means someone decided she was worth aiming at.",
  "/audio/wren/m05-ext-q1-4.mp3":
    "[warm] Arrival order doesn't matter. Danger sets the queue. Have another go.",
  "/audio/wren/m05-ext-q2.mp3":
    "[warm] The free skin party was the loudest message in the queue. Why did it go in the noise pile?",
  "/audio/wren/m05-ext-q2-1.mp3":
    "[warm] Right. Loud isn't the same as dangerous. With no login or money to hand over, it's noise.",
  "/audio/wren/m05-ext-q2-2.mp3":
    "[warm] Capitals don't make anything safe. What it asks for decides the pile. Have another go.",
  "/audio/wren/m05-ext-q2-3.mp3":
    "[warm] DMs can carry real hooks too. This one just asked for nothing real. Have another go.",
  "/audio/wren/m05-ext-q2-4.mp3":
    "[warm] The game doesn't decide it. What the message wants from her does. Have another go.",
  "/audio/wren/m05-ext-q3.mp3":
    "[warm] This address had streambox.com in it, but you still called it a disguise. Why?",
  "/audio/wren/m05-ext-q3-1.mp3":
    "[warm] Words at the end never decide it. The owner sits before the first slash. Have another go.",
  "/audio/wren/m05-ext-q3-2.mp3":
    "[warm] Every letter is right. Where it sits is the trick. Have another go.",
  "/audio/wren/m05-ext-q3-3.mp3":
    "[warm] Real brands do send messages. This address just isn't theirs. Have another go.",
  "/audio/wren/m05-ext-q3-4.mp3":
    "[warm] Right. After the slash, anyone can write anything. The owner was renew-billing.net, a stranger.",
  "/audio/wren/m05-ext-q4.mp3":
    "[warm] Every QR code looks much the same, whoever made it. Why read what one previews before you use it?",
  "/audio/wren/m05-ext-q4-1.mp3":
    "[warm] Speed isn't the point. The preview shows where the square really goes. Have another go.",
  "/audio/wren/m05-ext-q4-2.mp3":
    "[warm] Right. You can't read a square. The preview is the only way to see the owner before you go.",
  "/audio/wren/m05-ext-q4-3.mp3":
    "[warm] Short addresses can be fakes too. Read the owner, not the length. Have another go.",
  "/audio/wren/m05-ext-q4-4.mp3":
    "[warm] Scanning again shows the same place. Reading the owner is what tells you. Have another go.",
  "/audio/wren/m05-ext-q5.mp3":
    "[warm] Nadia checked the real school app instead of tapping the link. Why was that the safer check?",
  "/audio/wren/m05-ext-q5-1.mp3":
    "[warm] Speed doesn't matter. Where it goes does. Have another go.",
  "/audio/wren/m05-ext-q5-2.mp3":
    "[warm] His link only ever opens his page. Checking with it is the trap. Have another go.",
  "/audio/wren/m05-ext-q5-3.mp3":
    "[warm] Right. If something is really wrong, it shows in her real account. He can't reach that.",
  "/audio/wren/m05-ext-q5-4.mp3":
    "[warm] Looks can be copied. What matters is that she opened the real one herself. Have another go.",
};
