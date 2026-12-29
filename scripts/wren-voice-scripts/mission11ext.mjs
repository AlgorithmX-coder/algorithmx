/**
 * WREN's spoken scripts for the Case 11 extension ("Double Locked"),
 * separate from the on-screen text in app/explorers/extensions/case11.ts.
 * Same standard as mission01ext.mjs: one [tag] at the start by role, complete
 * sentences, and the SAME words as the screen. Every piece of answer feedback
 * and each debrief question is spoken too; those lines are built from the
 * content by app/explorers/extensions/voice.ts, and content.test.ts checks
 * every one here word for word, and that its clip is recorded.
 *
 * Record: node --env-file=.env.local scripts/generate-explorers-wren-mission.mjs 11ext --takes 1 --no-retake
 * (add --only <clip> or --skip <clip,clip> to leave signed-off clips alone)
 */
export const mission11extVoiceScripts = {
  "/audio/wren/m11-ext-briefing.mp3":
    "[warm] Welcome back, Agent. You closed Two-Factor, but SKELETON KEY has a new list, and one of Lily's old passwords is on it. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",
  "/audio/wren/m11-ext-s1.mp3":
    "[warm] One password from Lily's old fan forum has leaked, and SKELETON KEY has it. First, find every door that key still opens. Then pick the doors that need a second lock first.",
  "/audio/wren/m11-ext-s2.mp3":
    "[warm] Now build Lily's vault. Each slot has three parts to choose from. Pick the part that holds, then pick the reason why.",
  "/audio/wren/m11-ext-s3.mp3":
    "[warm] Last stage, Agent. Lily's second locks are on, and her inbox is busy. Some messages are real alerts. Some are SKELETON KEY asking for keys. Open each one, notice the feeling, check the address, then file it.",
  "/audio/wren/m11-ext-debrief.mp3":
    "[proud] Every door double locked, Agent. You found what one leaked key could open, built the vault, and caught every message asking for a key. SKELETON KEY can steal a password, but not your phone. Extension done.",

  // Stage 1, one stolen key (spot): every piece of feedback, then the closing line
  "/audio/wren/m11-ext-s1-forum.mp3":
    "[warm] The leak itself, with only one lock. The stolen key walks straight in.",
  "/audio/wren/m11-ext-s1-email.mp3":
    "[warm] Her master door, with the same key and one lock. That's the worst one to leave open.",
  "/audio/wren/m11-ext-s1-gamehub.mp3":
    "[warm] A different password, so the stolen key doesn't fit. It still deserves a second lock, but this key can't open it.",
  "/audio/wren/m11-ext-s1-music.mp3":
    "[warm] Reused, yes, but the second lock holds. Without her phone, the stolen password opens nothing.",
  "/audio/wren/m11-ext-s1-photos.mp3":
    "[warm] Same key, one lock. Every family picture, wide open.",
  "/audio/wren/m11-ext-s1-video.mp3":
    "[warm] Another reused door with nothing behind it. It opens.",
  "/audio/wren/m11-ext-s1-open-done.mp3":
    "[warm] Four doors open to one stolen key: the forum, her email, the photos and the video app. A different password kept one shut, and a second lock kept the other. Now, which doors get the second lock first?",
  "/audio/wren/m11-ext-s1-resets.mp3":
    "[warm] The master door. Whoever holds the email can reset everything else. It always goes first.",
  "/audio/wren/m11-ext-s1-card.mp3":
    "[warm] A saved card makes it a wallet. Wallets get two locks.",
  "/audio/wren/m11-ext-s1-weather.mp3":
    "[warm] Nothing to steal and nothing to reset. It can wait its turn.",
  "/audio/wren/m11-ext-s1-pictures.mp3":
    "[warm] These pictures can't be replaced. Things you can't replace get the second lock.",
  "/audio/wren/m11-ext-s1-quiz.mp3":
    "[warm] A high score is easy to lose and easy to win back. It can wait.",
  "/audio/wren/m11-ext-s1-solved.mp3":
    "[warm] Email first, because it can reset every other password. Then the saved card, and the photos nobody can replace. The weather app and the quiz can wait their turn.",

  // Stage 2, build the vault (verdict): every piece of feedback, then the closing line
  "/audio/wren/m11-ext-s2-yes.mp3":
    "[warm] Right. Now, why?",
  "/audio/wren/m11-ext-s2-master-no.mp3":
    "[warm] Not quite. This key guards every other one. Is any part of it on a list, or about Lily?",
  "/audio/wren/m11-ext-s2-master-1.mp3":
    "[warm] Length helps, but the cat one is long too. What's in it matters.",
  "/audio/wren/m11-ext-s2-master-2.mp3":
    "[warm] Right. Nothing to guess and nothing to look up. And it's the only one she has to remember.",
  "/audio/wren/m11-ext-s2-master-3.mp3":
    "[warm] Doubled or not, the leaked password is on the list. The rig tries it first.",
  "/audio/wren/m11-ext-s2-master-4.mp3":
    "[warm] Misty is all over her posts, and years are some of the first things the rig tries.",
  "/audio/wren/m11-ext-s2-others-no.mp3":
    "[warm] Not quite. Think about what happens to every door if one password leaks.",
  "/audio/wren/m11-ext-s2-others-1.mp3":
    "[warm] She never types them. The manager fills them in.",
  "/audio/wren/m11-ext-s2-others-2.mp3":
    "[warm] Length isn't the problem. One key on forty doors is.",
  "/audio/wren/m11-ext-s2-others-3.mp3":
    "[warm] The rig tries the old password with every number. A new number fools nobody.",
  "/audio/wren/m11-ext-s2-others-4.mp3":
    "[warm] Right. Forty different passwords means a leak opens one door, not forty.",
  "/audio/wren/m11-ext-s2-store-no.mp3":
    "[warm] Not quite. Picture someone else picking it up. What could they read?",
  "/audio/wren/m11-ext-s2-store-1.mp3":
    "[warm] Right. Even stolen, the vault is unreadable without the master passphrase.",
  "/audio/wren/m11-ext-s2-store-2.mp3":
    "[warm] A notes file opens for anyone who gets into the phone. Unlocked storage is a gift basket.",
  "/audio/wren/m11-ext-s2-store-3.mp3":
    "[warm] Bags get lost, borrowed and left open. Whoever finds it owns every account.",
  "/audio/wren/m11-ext-s2-store-4.mp3":
    "[warm] They don't. The passwords stay sealed in the vault.",
  "/audio/wren/m11-ext-s2-solved.mp3":
    "[warm] Vault built. A master key about nothing, forty different passwords made by the manager, and a vault that's useless without the key. One brain, one key, forty locks.",

  // Stage 3, the busy inbox (inbox): every piece of feedback, then the closing line
  "/audio/wren/m11-ext-s3-tried.mp3":
    "[warm] It pushes fear: someone has her password. That's a real worry, so it feels urgent. The last two chunks are pixelplay.com, the real owner. It's real, and it's the second lock doing its job.",
  "/audio/wren/m11-ext-s3-hint-both-urgent.mp3":
    "[warm] Look at the feeling again. Something in this message is pushing you: fear, greed or rush. The feeling can't settle real or fake. Check the address, and read its last two chunks.",
  "/audio/wren/m11-ext-s3-hint-feeling-urgent.mp3":
    "[warm] Look at the feeling again. Something in this message is pushing you: fear, greed or rush. You got real or fake right.",
  "/audio/wren/m11-ext-s3-hint-address.mp3":
    "[warm] You got the feeling right. The feeling can't settle real or fake. Check the address, and read its last two chunks.",
  "/audio/wren/m11-ext-s3-mycode.mp3":
    "[warm] No threat, no prize and no clock. She asked for this code a moment ago. The last two chunks are gamehub.com, and accounts is just a room inside the real site. Real, and it says never to share the code.",
  "/audio/wren/m11-ext-s3-hint-both-calm.mp3":
    "[warm] Look at the feeling again. Is anything here really scaring you, tempting you or rushing you? The feeling can't settle real or fake. Check the address, and read its last two chunks.",
  "/audio/wren/m11-ext-s3-hint-feeling-calm.mp3":
    "[warm] Look at the feeling again. Is anything here really scaring you, tempting you or rushing you? You got real or fake right.",
  "/audio/wren/m11-ext-s3-replycode.mp3":
    "[warm] It pushes rush, with a five-minute clock, and fear of being locked out. The owner is gamehub-helpdesk.net, a name a stranger made up. And a code is a key. No real company ever asks for it.",
  "/audio/wren/m11-ext-s3-yearly.mp3":
    "[warm] It's polite and calm, with no clock at all. It wants her relaxed. The last two chunks are safe-check.net, a stranger. snugvault.com is glued on the front. And a real vault never asks for the master key.",
  "/audio/wren/m11-ext-s3-device.mp3":
    "[warm] It pushes fear: a stranger's laptop might be in her vault. That feels urgent. The last two chunks are snugvault.com, the real owner. Real, and it sends her to the app, with nothing to tap.",
  "/audio/wren/m11-ext-s3-off.mp3":
    "[warm] It pushes fear of losing the account, and rush, with a one-hour clock. The last two chunks are account-locks.com, a stranger. pixelplay is only a room in the middle.",
  "/audio/wren/m11-ext-s3-solved.mp3":
    "[warm] Inbox filed. Two real alerts felt scary, and one fake felt calm. The address told you who really sent each one. And not one real message asked for a code or the master key. Codes are keys.",

  // The agent debrief: each question, then the reason for every option
  "/audio/wren/m11-ext-q1.mp3":
    "[warm] Why is a password manager better than trying to remember forty strong passwords?",
  "/audio/wren/m11-ext-q1-1.mp3":
    "[warm] Your brain is fine. The job is just too big for any brain. Have another go.",
  "/audio/wren/m11-ext-q1-2.mp3":
    "[warm] The opposite. They make long, random ones that nobody has to remember. Have another go.",
  "/audio/wren/m11-ext-q1-3.mp3":
    "[warm] Right. It isn't laziness. An impossible job needs a tool. She remembers one key, and the manager does the rest.",
  "/audio/wren/m11-ext-q1-4.mp3":
    "[warm] She still has one: the master passphrase. Just one. Have another go.",

  "/audio/wren/m11-ext-q2.mp3":
    "[warm] The music app had the reused password, but it stayed shut. Why?",
  "/audio/wren/m11-ext-q2-1.mp3":
    "[warm] Right. One stolen lock, and zero doors. A thief needs both the password and her phone.",
  "/audio/wren/m11-ext-q2-2.mp3":
    "[warm] The rig tries every door. The second lock is what stopped it. Have another go.",
  "/audio/wren/m11-ext-q2-3.mp3":
    "[warm] The rig already had the password. It didn't need to guess. Have another go.",
  "/audio/wren/m11-ext-q2-4.mp3":
    "[warm] The password stays the same. The code is the second lock. Have another go.",

  "/audio/wren/m11-ext-q3.mp3":
    "[warm] Why did email get the second lock before anything else?",
  "/audio/wren/m11-ext-q3-1.mp3":
    "[warm] How often she uses it isn't the point. What it can reset is. Have another go.",
  "/audio/wren/m11-ext-q3-2.mp3":
    "[warm] The photos are in the cloud. Email matters because of what it unlocks. Have another go.",
  "/audio/wren/m11-ext-q3-3.mp3":
    "[warm] Easy or not, it goes first because of what it controls. Have another go.",
  "/audio/wren/m11-ext-q3-4.mp3":
    "[warm] Right. Whoever holds the email can reset the rest. It's the master door.",

  "/audio/wren/m11-ext-q4.mp3":
    "[warm] Why must the master passphrase never be about Lily herself?",
  "/audio/wren/m11-ext-q4-1.mp3":
    "[warm] Facts about yourself are easy to remember. That's exactly why the rig tries them. Have another go.",
  "/audio/wren/m11-ext-q4-2.mp3":
    "[warm] Right. Misty is all over her posts. Nothing about you, ever, in the key to everything.",
  "/audio/wren/m11-ext-q4-3.mp3":
    "[warm] Some are long. Long or short, if it can be looked up, it can be guessed. Have another go.",
  "/audio/wren/m11-ext-q4-4.mp3":
    "[warm] It would accept them. The rig would guess them. Have another go.",

  "/audio/wren/m11-ext-q5.mp3":
    "[warm] The yearly vault check was polite and calm. How could Lily tell it was fake, even before the address?",
  "/audio/wren/m11-ext-q5-1.mp3":
    "[warm] Calm fakes are common. No clock proves nothing. Have another go.",
  "/audio/wren/m11-ext-q5-2.mp3":
    "[warm] They do. SnugVault sent her a real alert about a new laptop. It just never asks for the key. Have another go.",
  "/audio/wren/m11-ext-q5-3.mp3":
    "[warm] Right. The master key stays in her head and her own app. Anything asking for it is a fake.",
  "/audio/wren/m11-ext-q5-4.mp3":
    "[warm] Real messages are polite too. The ask is what gives it away. Have another go.",
};
