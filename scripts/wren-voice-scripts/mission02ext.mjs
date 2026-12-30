/**
 * WREN's spoken scripts for the Case 02 extension ("The Golden Ticket"),
 * separate from the on-screen text in app/explorers/extensions/case02.ts.
 * Same standard as mission01ext.mjs: one [tag] at the start by role, complete
 * sentences, and the SAME words as the screen. Every piece of answer feedback
 * and each debrief question is spoken too; those lines are built from the
 * content by app/explorers/extensions/voice.ts, and content.test.ts checks
 * every one here word for word, and that its clip is recorded.
 *
 * Record: node --env-file=.env.local scripts/generate-explorers-wren-mission.mjs 02ext --takes 3
 * (add --only <clip> or --skip <clip,clip> to leave signed-off clips alone)
 */
export const mission02extVoiceScripts = {
  "/audio/wren/m02-ext-briefing.mp3":
    "[warm] Welcome back, Agent. You closed the Too Good To Be True case, but SIREN is back with new bait. It's called the Golden Ticket, and it's quieter than last time, with a much wider net. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",

  "/audio/wren/m02-ext-s1.mp3":
    "[warm] SIREN's new post is going round the school chat. Read it line by line, and tap every line that's bait. Then do the same with her claim form. Some lines are just a normal part of a post, so leave those alone.",

  "/audio/wren/m02-ext-s2.mp3":
    "[warm] SIREN never sends just one message. Here's what's going round school today. Sort each card. Does it carry SIREN's fingerprints, or is it nothing to do with her? Look for the same address, the same prize and the same clock.",

  "/audio/wren/m02-ext-s3.mp3":
    "[warm] Last stage, Agent. Your friend Sam claimed a Golden Ticket last night, and now he's worried. Help him put things right, one step at a time.",

  "/audio/wren/m02-ext-debrief.mp3":
    "[proud] That's the Golden Ticket torn up, Agent. You saw through the bait, followed SIREN's funnel by its fingerprints, and helped a friend bounce back. Extension done.",

  // Stage 1, pick the bait apart (tap the giveaways): every piece of feedback, then the closing line
  "/audio/wren/m02-ext-s1-birthday.mp3":
    "[warm] That's just a friendly opening. A birthday on its own isn't too good to be true.",
  "/audio/wren/m02-ext-s1-chosen.mp3":
    "[warm] You never entered anything, and everyone got the same line. Being told you're the special one is flattery, and flattery is bait.",
  "/audio/wren/m02-ext-s1-prize.mp3":
    "[warm] A brand-new console and a year of games, for nothing? Nobody hands out a prize that big for free. The bigger the promise, the bigger the trap.",
  "/audio/wren/m02-ext-s1-scale.mp3":
    "[warm] A thousand free consoles in one day isn't a giveaway. It's a net, wide enough to catch everyone.",
  "/audio/wren/m02-ext-s1-clock.mp3":
    "[warm] A deadline is there so you don't stop and think. A real giveaway gives you time to check.",
  "/audio/wren/m02-ext-s1-fee.mp3":
    "[warm] A real prize never asks you to pay first. Free with a fee isn't free. That little fee is the whole point.",
  "/audio/wren/m02-ext-s1-signoff.mp3":
    "[warm] That's just a friendly sign-off. It's a normal part of any post.",
  "/audio/wren/m02-ext-s1-web.mp3":
    "[warm] That address isn't PixelPlay's. A real PixelPlay giveaway would be on PixelPlay's own page, not on a site you've never heard of.",
  "/audio/wren/m02-ext-s1-post-done.mp3":
    "[warm] That's the bait. Being chosen, a giant prize, a thousand winners, a midnight clock, a fee to claim and an address that isn't PixelPlay's. Now for her claim form.",
  "/audio/wren/m02-ext-s1-name.mp3":
    "[warm] A first name on its own is pretty harmless. It's fine to leave.",
  "/audio/wren/m02-ext-s1-game.mp3":
    "[warm] Harmless. It's only there to make the form feel friendly and normal.",
  "/audio/wren/m02-ext-s1-password.mp3":
    "[warm] Never. No prize needs your password. It's the key to your whole account, and it's what SIREN is really after.",
  "/audio/wren/m02-ext-s1-card.mp3":
    "[warm] No free prize needs your card. Your card number is money. Black it out.",
  "/audio/wren/m02-ext-s1-address.mp3":
    "[warm] Your home address tells a stranger exactly where you live. Never hand it over for a prize.",
  "/audio/wren/m02-ext-s1-colour.mp3":
    "[warm] Silly and harmless. It just makes the form look like fun.",
  "/audio/wren/m02-ext-s1-solved.mp3":
    "[warm] Bait spotted, and the net disarmed. A first name, a favourite game and a colour are harmless. A password, a card number and a home address? No prize is worth those.",

  // Stage 2, follow the funnel (one pile each): every piece of feedback, then the closing line
  "/audio/wren/m02-ext-s2-dm.mp3":
    "[warm] Same prize, same midnight clock, same address. And the account behind the name is two days old and not verified. That's SIREN in a new costume.",
  "/audio/wren/m02-ext-s2-dm-hint.mp3":
    "[warm] Look again. Check the card for her address, her prize or her clock, and check who is behind the name.",
  "/audio/wren/m02-ext-s2-chat.mp3":
    "[warm] No address this time, but the same prize and the same midnight clock. One scam, in another costume.",
  "/audio/wren/m02-ext-s2-chat-hint.mp3":
    "[warm] Look again. Even without an address, are any of her fingerprints on it?",
  "/audio/wren/m02-ext-s2-real.mp3":
    "[warm] This is the real, verified PixelPlay page, posting for everyone. It asks for nothing, and none of SIREN's fingerprints are on it. She just borrowed the birthday.",
  "/audio/wren/m02-ext-s2-real-hint.mp3":
    "[warm] Look again. Talking about the birthday isn't a fingerprint. Is her address, her prize or her clock on it?",
  "/audio/wren/m02-ext-s2-poster.mp3":
    "[warm] Her address, her prize and her midnight clock, on paper this time. A poster is just one more costume.",
  "/audio/wren/m02-ext-s2-poster-hint.mp3":
    "[warm] Look again. Compare it with her fingerprints, one by one.",
  "/audio/wren/m02-ext-s2-receipt.mp3":
    "[warm] A calm receipt from the real StreamNow. There's no prize, no clock and no strange address. Nothing to do with SIREN.",
  "/audio/wren/m02-ext-s2-receipt-hint.mp3":
    "[warm] Look again. Is there a prize, a clock or her address anywhere on it?",
  "/audio/wren/m02-ext-s2-sale.mp3":
    "[warm] A small, slightly boring deal from GameHub's own verified page. Real deals look like this, and none of SIREN's fingerprints are on it.",
  "/audio/wren/m02-ext-s2-sale-hint.mp3":
    "[warm] Look again. A small deal on a brand's own page isn't a fingerprint. Is anything of hers on it?",
  "/audio/wren/m02-ext-s2-form.mp3":
    "[warm] That's her own claim form, the net at the end of the funnel. Every message points here.",
  "/audio/wren/m02-ext-s2-form-hint.mp3":
    "[warm] Look again. Whose address is this page on?",
  "/audio/wren/m02-ext-s2-squeeze.mp3":
    "[warm] The same prize, and the squeeze. Telling you nearly everyone has claimed is the clock pushing harder.",
  "/audio/wren/m02-ext-s2-squeeze-hint.mp3":
    "[warm] Look again. There's no address here, but which prize is it talking about?",
  "/audio/wren/m02-ext-s2-solved.mp3":
    "[warm] Five cards in the funnel, and three with nothing to do with it. The real PixelPlay page and a small real deal had none of her fingerprints. Match the fingerprints, and every costume falls off.",

  // Stage 3, reel sam back in (helping a friend): every piece of feedback, then the closing line
  "/audio/wren/m02-ext-s3-fee-1.mp3":
    "[warm] Sam pays again. No console comes, and a third fee appears the next day. There is no console. Every fee just feeds the scam. Try this step again.",
  "/audio/wren/m02-ext-s3-fee-2.mp3":
    "[warm] Sam closes the page and pays nothing more. SIREN's second fee goes nowhere. Right. There was never a console, so the first move is to stop handing over more.",
  "/audio/wren/m02-ext-s3-fee-3.mp3":
    "[warm] SIREN replies with a friendly excuse and a new page to pay on. Now she knows Sam is listening. Never reply. A reply only tells SIREN that someone is listening. Try this step again.",
  "/audio/wren/m02-ext-s3-fee-4.mp3":
    "[warm] Half a fee still reaches SIREN, and she asks for the rest. Any payment feeds the scam. Stop paying altogether. Try this step again.",
  "/audio/wren/m02-ext-s3-password-1.mp3":
    "[warm] Sam opens the PixelPlay app himself and sets a brand-new password. The one SIREN copied stops working. Yes. The stolen password works until it's changed, so change it in the real app now.",
  "/audio/wren/m02-ext-s3-password-2.mp3":
    "[warm] That night, SIREN signs in as Sam and changes the email address on his account. Waiting gives SIREN time to use it. Change it now. Try this step again.",
  "/audio/wren/m02-ext-s3-password-3.mp3":
    "[warm] The link opens SIREN's page again, and Sam types his new password straight into it. The link is the trap. Only change it in the real app. Try this step again.",
  "/audio/wren/m02-ext-s3-password-4.mp3":
    "[warm] SIREN already has the old password, so the door opens again. SIREN knows the old one. Sam needs a brand-new password, and to keep it. Try this step again.",
  "/audio/wren/m02-ext-s3-card-1.mp3":
    "[warm] A week later, more payments appear on his card. Small now, but SIREN has his card number and his address. An adult and the bank need to know. Try this step again.",
  "/audio/wren/m02-ext-s3-card-2.mp3":
    "[warm] SIREN still has the first card number, and keeps using it. A new card next time doesn't protect the one SIREN already has. Try this step again.",
  "/audio/wren/m02-ext-s3-card-3.mp3":
    "[warm] Sam tells his dad about both. Together they call the bank, which stops the card and watches for any more payments. Right. The bank can stop a card, but nobody can take an address back. So Sam and his dad watch for strange post or messages that use it.",
  "/audio/wren/m02-ext-s3-card-4.mp3":
    "[warm] SIREN asks for Sam's card number again, so she can send a refund. SIREN never gives money back. She only asks for more. Try this step again.",
  "/audio/wren/m02-ext-s3-report-1.mp3":
    "[warm] They're gone from Sam's phone, but still out there, catching other people. Deleting only hides it. Reporting gets it taken down. Try this step again.",
  "/audio/wren/m02-ext-s3-report-2.mp3":
    "[warm] SIREN blocks Sam and opens a new account the same day. Never reply. Reporting shuts it down, and a message doesn't. Try this step again.",
  "/audio/wren/m02-ext-s3-report-3.mp3":
    "[warm] Sam's follow makes the fake account look more popular, so more people trust it. Following only helps it look real. Report it instead. Try this step again.",
  "/audio/wren/m02-ext-s3-report-4.mp3":
    "[warm] The post and the fake account are reported, so they can be taken down before they reel in the next person. Yes. Reporting protects everyone after you.",
  "/audio/wren/m02-ext-s3-warn-1.mp3":
    "[warm] Two friends tap the link before they read Sam's warning. Forwarding spreads the live bait. Warn them in your own words instead. Try this step again.",
  "/audio/wren/m02-ext-s3-warn-2.mp3":
    "[warm] Sam tells the group it's a scam, with no link. Nobody else claims a ticket, and his friends thank him. Right. A clear warning protects them. And it isn't his fault, because SIREN built it to catch people.",
  "/audio/wren/m02-ext-s3-warn-3.mp3":
    "[warm] Three more friends claim a Golden Ticket that week. Silence lets his friends get caught too. It isn't his fault, so he can speak up. Try this step again.",
  "/audio/wren/m02-ext-s3-warn-4.mp3":
    "[warm] By the time Sam speaks up, his friend Ava has used her card too. Warning people early is the whole point. Do it now. Try this step again.",
  "/audio/wren/m02-ext-s3-solved.mp3":
    "[warm] Sam's back in control. He stopped paying, changed his password, got his dad onto the bank, reported the scam and warned his friends. SIREN still has his address, so he and his dad will watch for strange letters and messages. Getting caught isn't the end.",

  // The agent debrief: each question, then the reason for every option
  "/audio/wren/m02-ext-q1.mp3":
    "[warm] SIREN's post promised a free console to every fan who claims. Why is that a warning sign, even before you check who sent it?",
  "/audio/wren/m02-ext-q1-1.mp3":
    "[warm] Consoles get posted all the time. The warning is the size of the promise. Have another go.",
  "/audio/wren/m02-ext-q1-2.mp3":
    "[warm] Real ones do, but small and public, like a little off a game. The warning is a giant prize for everyone. Have another go.",
  "/audio/wren/m02-ext-q1-3.mp3":
    "[warm] Right. Nobody gives a console to everyone for nothing. The prize was never real. It was the bait.",
  "/audio/wren/m02-ext-q1-4.mp3":
    "[warm] SIREN's post was spelt perfectly. The promise itself is the alarm. Have another go.",
  "/audio/wren/m02-ext-q2.mp3":
    "[warm] The Golden Ticket was free, but it wanted a small delivery fee. What was that fee really for?",
  "/audio/wren/m02-ext-q2-1.mp3":
    "[warm] Right. A real prize never asks you to pay first. The fee was the point, and then came a second one.",
  "/audio/wren/m02-ext-q2-2.mp3":
    "[warm] There was never a console to post. The fee was how SIREN made her money. Have another go.",
  "/audio/wren/m02-ext-q2-3.mp3":
    "[warm] A fee doesn't prove anyone's age. It only takes money. Have another go.",
  "/audio/wren/m02-ext-q2-4.mp3":
    "[warm] Everybody was told they were chosen. The fee was the catch, not a check. Have another go.",
  "/audio/wren/m02-ext-q3.mp3":
    "[warm] Why did the corridor poster belong in SIREN's funnel, even though it looked nothing like her DM?",
  "/audio/wren/m02-ext-q3-1.mp3":
    "[warm] Plenty of posters are real. It was the matching details that gave it away. Have another go.",
  "/audio/wren/m02-ext-q3-2.mp3":
    "[warm] Capitals prove nothing either way. Look for the details SIREN reuses. Have another go.",
  "/audio/wren/m02-ext-q3-3.mp3":
    "[warm] Lots of messages turn up at school. Only the matching details link them. Have another go.",
  "/audio/wren/m02-ext-q3-4.mp3":
    "[warm] Right. Those are her fingerprints. One scam can wear many costumes.",
  "/audio/wren/m02-ext-q4.mp3":
    "[warm] Two accounts both used the PixelPlay name. Why trust the verified one with millions of followers, and not the one made two days ago?",
  "/audio/wren/m02-ext-q4-1.mp3":
    "[warm] Anyone can type official into a name. A real brand doesn't need to. Have another go.",
  "/audio/wren/m02-ext-q4-2.mp3":
    "[warm] Right. The name is a costume. The account behind it, brand-new or verified, tells you who is really talking.",
  "/audio/wren/m02-ext-q4-3.mp3":
    "[warm] Who posted first doesn't settle it. The account behind the name does. Have another go.",
  "/audio/wren/m02-ext-q4-4.mp3":
    "[warm] It sent everyone the same thing. A real giveaway is public, on the brand's own page. Have another go.",
  "/audio/wren/m02-ext-q5.mp3":
    "[warm] The claim form asked for a first name and a password. Why black out the password, but leave the first name?",
  "/audio/wren/m02-ext-q5-1.mp3":
    "[warm] Where a box sits doesn't matter. What it gives away does. Have another go.",
  "/audio/wren/m02-ext-q5-2.mp3":
    "[warm] It's the other way round. A first name on its own is harmless. A password is a key. Have another go.",
  "/audio/wren/m02-ext-q5-3.mp3":
    "[warm] Right. No prize ever needs your password. That box was what SIREN was really after.",
  "/audio/wren/m02-ext-q5-4.mp3":
    "[warm] That's the excuse SIREN wrote on her form. A real prize never needs your password. Have another go.",
};
