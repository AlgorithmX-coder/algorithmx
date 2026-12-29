/**
 * WREN's spoken scripts for the Case 15 extension ("Frame Job"),
 * separate from the on-screen text in app/explorers/extensions/case15.ts.
 * Same standard as mission01ext.mjs: one [tag] at the start by role, complete
 * sentences, and the SAME words as the screen. Every piece of answer feedback
 * and each debrief question is spoken too; those lines are built from the
 * content by app/explorers/extensions/voice.ts, and content.test.ts checks
 * every one here word for word, and that its clip is recorded.
 *
 * Record: node --env-file=.env.local scripts/generate-explorers-wren-mission.mjs 15ext --takes 1 --no-retake
 * (add --only <clip> or --skip <clip,clip> to leave signed-off clips alone)
 */
export const mission15extVoiceScripts = {
  "/audio/wren/m15-ext-briefing.mp3":
    "[warm] Welcome back, Agent. You closed Spoofing, but MIMIC has built a new hall of mirrors, and Hannah keeps getting sent into it. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",
  "/audio/wren/m15-ext-s1.mp3":
    "[warm] Two login pages, both pixel perfect. One is a mirror, and one is real. Your eyes can't help here. Tap the lines that really tell you which is which.",
  "/audio/wren/m15-ext-s2.mp3":
    "[warm] Now read the frame itself. Here are five address bars from Hannah's browser history. Is each one really who it claims to be, or a mirror in disguise? Then pick the reason why.",
  "/audio/wren/m15-ext-s3.mp3":
    "[warm] Last stage, Agent. Four logins, four moments. For each one, make Hannah's call. Then pick the reason why.",
  "/audio/wren/m15-ext-debrief.mp3":
    "[proud] Mirrors smashed, Agent. You found the clues outside the pixels, read every frame right to left, and let the vault do the checking. MIMIC can copy any face he likes. He still can't copy an address. Extension done.",

  // Stage 1, where the clues live (spot): every piece of feedback, then the closing line
  "/audio/wren/m15-ext-s1-logo.mp3":
    "[warm] Copied in one click, so of course it's perfect. A perfect logo can't tell you anything.",
  "/audio/wren/m15-ext-s1-bar.mp3":
    "[warm] Read it right to left. The owner is com-signin.net, wearing PixelPlay's face.",
  "/audio/wren/m15-ext-s1-arrive.mp3":
    "[warm] Real logins are places you go to. This one was a place she got sent.",
  "/audio/wren/m15-ext-s1-fonts.mp3":
    "[warm] Mirrors copy the fonts as well. Matching pixels prove nothing either way.",
  "/audio/wren/m15-ext-s1-ask.mp3":
    "[warm] A page that wants your login before anything else was built for the login.",
  "/audio/wren/m15-ext-s1-footer.mp3":
    "[warm] Stolen along with everything else. A footer is just more pixels.",
  "/audio/wren/m15-ext-s1-mirror-done.mp3":
    "[warm] Three clues: the address, the arrival and the ask. Not one of them was in the pixels. Now a harder one. The next page is the real thing.",
  "/audio/wren/m15-ext-s1-badge.mp3":
    "[warm] The page drew that badge. A mirror can draw exactly the same one, so it proves nothing.",
  "/audio/wren/m15-ext-s1-frame.mp3":
    "[warm] The frame belongs to the browser, and the owner is gamehub.com. That's real proof.",
  "/audio/wren/m15-ext-s1-typed.mp3":
    "[warm] She went there on purpose. A mirror can't catch an address you type yourself.",
  "/audio/wren/m15-ext-s1-look.mp3":
    "[warm] The mirror was perfect too. The look can't prove a thing.",
  "/audio/wren/m15-ext-s1-vault.mp3":
    "[warm] The vault only fills on the exact site it saved. It just checked the address for her.",
  "/audio/wren/m15-ext-s1-millions.mp3":
    "[warm] Anyone can type that onto a page. It's a claim, not proof.",
  "/audio/wren/m15-ext-s1-solved.mp3":
    "[warm] Three proofs: the frame, the way she arrived, and the vault. The padlock badge and the perfect look proved nothing at all. The proof always lives outside the pixels.",

  // Stage 2, read the frame (forensics): every piece of feedback, then the closing line
  "/audio/wren/m15-ext-s2-yes-disguise.mp3":
    "[warm] Right. It's a disguise. Now, why?",
  "/audio/wren/m15-ext-s2-no-gamehub.mp3":
    "[warm] Not quite. Use the rule: find the first single slash and read the two chunks just before it. Is that gamehub.com?",
  "/audio/wren/m15-ext-s2-front-1.mp3":
    "[warm] It's at the front, but the owner sits at the end, just before the slash.",
  "/audio/wren/m15-ext-s2-front-2.mp3":
    "[warm] Right. The two chunks before the first slash are login-secure.net. gamehub.com is just a costume on the front.",
  "/audio/wren/m15-ext-s2-front-3.mp3":
    "[warm] Page names after the slash never decide anything. Read before it.",
  "/audio/wren/m15-ext-s2-front-4.mp3":
    "[warm] They can. accounts.gamehub.com has two. What matters is the last two chunks.",
  "/audio/wren/m15-ext-s2-yes-gamehub.mp3":
    "[warm] Right. It really is GameHub. Now, why?",
  "/audio/wren/m15-ext-s2-accounts-1.mp3":
    "[warm] Anyone can put accounts at the front. The owner is what counts.",
  "/audio/wren/m15-ext-s2-accounts-2.mp3":
    "[warm] So did the mirrors. The look never settles it. The owner does.",
  "/audio/wren/m15-ext-s2-accounts-3.mp3":
    "[warm] Short mirrors exist too. Read the owner, not the length.",
  "/audio/wren/m15-ext-s2-accounts-4.mp3":
    "[warm] Right. Whatever sits in front, the owner is gamehub.com. It really is GameHub.",
  "/audio/wren/m15-ext-s2-no-pixelplay.mp3":
    "[warm] Not quite. Use the rule: find the first single slash and read the two chunks just before it. Is that pixelplay.com?",
  "/audio/wren/m15-ext-s2-swap-1.mp3":
    "[warm] Short fakes are easy to make. Check every letter of the owner.",
  "/audio/wren/m15-ext-s2-swap-2.mp3":
    "[warm] Right. Read it letter by letter. The name is different, and a stranger owns it.",
  "/audio/wren/m15-ext-s2-swap-3.mp3":
    "[warm] Anyone can get a name that ends in com. The name in front has to be exactly right.",
  "/audio/wren/m15-ext-s2-swap-4.mp3":
    "[warm] Anyone can call a page sign in. Look before the slash.",
  "/audio/wren/m15-ext-s2-no-snugvault.mp3":
    "[warm] Not quite. Use the rule: find the first single slash and read the two chunks just before it. Is that snugvault.com?",
  "/audio/wren/m15-ext-s2-glue-1.mp3":
    "[warm] Fakes put the brand's name in all the time. Where it sits is what counts.",
  "/audio/wren/m15-ext-s2-glue-2.mp3":
    "[warm] Words after the slash never decide the owner. Look before it.",
  "/audio/wren/m15-ext-s2-glue-3.mp3":
    "[warm] They do. The real one is snugvault.com. This just isn't it.",
  "/audio/wren/m15-ext-s2-glue-4.mp3":
    "[warm] Right. snugvault-login.com is a brand new name, owned by a stranger. It isn't SnugVault.",
  "/audio/wren/m15-ext-s2-yes-pixelplay.mp3":
    "[warm] Right. It really is PixelPlay. Now, why?",
  "/audio/wren/m15-ext-s2-scary-1.mp3":
    "[warm] Right. Whatever sits around it, the owner is pixelplay.com. It really is PixelPlay.",
  "/audio/wren/m15-ext-s2-scary-2.mp3":
    "[warm] Real sites often do. The front can be anything. Read the owner.",
  "/audio/wren/m15-ext-s2-scary-3.mp3":
    "[warm] Scary words after the slash don't decide anything. The owner does.",
  "/audio/wren/m15-ext-s2-scary-4.mp3":
    "[warm] Length proves nothing, either way. Read the owner.",
  "/audio/wren/m15-ext-s2-solved.mp3":
    "[warm] Five address bars read. Two really were GameHub and PixelPlay, and three were mirrors in costume. The frame never lies, Agent. You just have to read it right to left.",

  // Stage 3, when the vault goes quiet (verdict): every piece of feedback, then the closing line
  "/audio/wren/m15-ext-s3-yes.mp3":
    "[warm] Right. Now, why?",
  "/audio/wren/m15-ext-s3-quiet-no.mp3":
    "[warm] Not quite. Think about what the vault checks before it fills anything.",
  "/audio/wren/m15-ext-s3-quiet-1.mp3":
    "[warm] It isn't slow. It compared the address and refused. That silence is a warning.",
  "/audio/wren/m15-ext-s3-quiet-2.mp3":
    "[warm] Hands don't read addresses. The vault does, and it just said no.",
  "/audio/wren/m15-ext-s3-quiet-3.mp3":
    "[warm] Right. gamehub-xp-weekend.net isn't gamehub.com, so the vault stayed quiet. That silence is a siren.",
  "/audio/wren/m15-ext-s3-quiet-4.mp3":
    "[warm] A real one might. The trouble is where this page lives, not what it wants.",
  "/audio/wren/m15-ext-s3-plain-no.mp3":
    "[warm] Not quite. Forget the look. Think about how she got there, and what her vault just did.",
  "/audio/wren/m15-ext-s3-plain-1.mp3":
    "[warm] Right. She went there herself, and the vault matched the exact address. A plain page is still the real page.",
  "/audio/wren/m15-ext-s3-plain-2.mp3":
    "[warm] Mirrors can look plain too. The look never settles it, either way.",
  "/audio/wren/m15-ext-s3-plain-3.mp3":
    "[warm] Any page can draw a badge, real or fake. It proves nothing either way.",
  "/audio/wren/m15-ext-s3-plain-4.mp3":
    "[warm] It doesn't fill every page. It only fills where the address matches.",
  "/audio/wren/m15-ext-s3-master-no.mp3":
    "[warm] Not quite. Read the frame, not the banner. Then think about where her vault really lives.",
  "/audio/wren/m15-ext-s3-master-1.mp3":
    "[warm] Real pages can draw badges too. A badge proves nothing either way. The frame does.",
  "/audio/wren/m15-ext-s3-master-2.mp3":
    "[warm] Right. The banner is the page talking. The frame is the browser, and it names a stranger.",
  "/audio/wren/m15-ext-s3-master-3.mp3":
    "[warm] Too late by then. With the master passphrase, a stranger can open every login in her vault.",
  "/audio/wren/m15-ext-s3-master-4.mp3":
    "[warm] It can, the moment she types it in. That's what this page was built for.",
  "/audio/wren/m15-ext-s3-library-no.mp3":
    "[warm] Not quite. Whose computer is this, really?",
  "/audio/wren/m15-ext-s3-library-1.mp3":
    "[warm] Speed isn't it. The saved password is the risk.",
  "/audio/wren/m15-ext-s3-library-2.mp3":
    "[warm] Nothing here says so. The risk is the next person in that seat.",
  "/audio/wren/m15-ext-s3-library-3.mp3":
    "[warm] Nothing stops it. That's why she has to say no herself.",
  "/audio/wren/m15-ext-s3-library-4.mp3":
    "[warm] Right. A shared computer remembers for everyone. The next person would walk straight into her PixelPlay.",
  "/audio/wren/m15-ext-s3-solved.mp3":
    "[warm] Four logins, four right calls. A quiet vault means stop. Her own bookmark and a matching vault mean go. And the master passphrase only goes into SnugVault's own app. Eyes retired, Agent.",

  // The agent debrief: each question, then the reason for every option
  "/audio/wren/m15-ext-q1.mp3":
    "[warm] The mirror and the real login both looked perfect. Why couldn't the look settle it?",
  "/audio/wren/m15-ext-q1-1.mp3":
    "[warm] They were the same. Mirrors copy the real logo, so sharpness can't help. Have another go.",
  "/audio/wren/m15-ext-q1-2.mp3":
    "[warm] Right. The look is stolen, so it proves nothing. The clues live in the address, the arrival and the ask.",
  "/audio/wren/m15-ext-q1-3.mp3":
    "[warm] Mirrors are small, so they're often faster. Speed proves nothing. Have another go.",
  "/audio/wren/m15-ext-q1-4.mp3":
    "[warm] Zooming finds nothing. The pixels are copied exactly. Have another go.",

  "/audio/wren/m15-ext-q2.mp3":
    "[warm] The real GameHub page had a padlock badge in its banner. Why trust the frame, not the badge?",
  "/audio/wren/m15-ext-q2-1.mp3":
    "[warm] Real pages draw them too, like the real GameHub one. A badge proves nothing either way. Have another go.",
  "/audio/wren/m15-ext-q2-2.mp3":
    "[warm] Size isn't it. The frame is the part no page can draw on. Have another go.",
  "/audio/wren/m15-ext-q2-3.mp3":
    "[warm] Right. The frame is the browser's turf. The page belongs to whoever made it.",
  "/audio/wren/m15-ext-q2-4.mp3":
    "[warm] A badge means nothing at all. The page drew it, so it says whatever the page wants. Have another go.",

  "/audio/wren/m15-ext-q3.mp3":
    "[warm] Why did it matter that Hannah typed gamehub.com herself?",
  "/audio/wren/m15-ext-q3-1.mp3":
    "[warm] Right. Places you go to on purpose can't be swapped for a mirror. Places you get sent to can.",
  "/audio/wren/m15-ext-q3-2.mp3":
    "[warm] Speed has nothing to do with it. Where she ends up does. Have another go.",
  "/audio/wren/m15-ext-q3-3.mp3":
    "[warm] The badge is part of the page. Typing changes where she goes, not what the page draws. Have another go.",
  "/audio/wren/m15-ext-q3-4.mp3":
    "[warm] Not every one. But a link can send you anywhere, and a typed address can't. Have another go.",

  "/audio/wren/m15-ext-q4.mp3":
    "[warm] The vault went quiet on a perfect-looking page. Why is that silence a siren?",
  "/audio/wren/m15-ext-q4-1.mp3":
    "[warm] It doesn't. It went quiet because it checked the address and said no. Have another go.",
  "/audio/wren/m15-ext-q4-2.mp3":
    "[warm] Passwords don't run out like that. The vault refused the address. Have another go.",
  "/audio/wren/m15-ext-q4-3.mp3":
    "[warm] That's exactly what the mirror hopes she'll do. The silence means stop. Have another go.",
  "/audio/wren/m15-ext-q4-4.mp3":
    "[warm] Right. The vault reads the address her eyes skip. Quiet means wrong address, so it's a mirror.",

  "/audio/wren/m15-ext-q5.mp3":
    "[warm] The mirror wanted her master passphrase. Why does it only ever go into SnugVault's own app?",
  "/audio/wren/m15-ext-q5-1.mp3":
    "[warm] Speed isn't it. Who is asking for it is. Have another go.",
  "/audio/wren/m15-ext-q5-2.mp3":
    "[warm] Right. One master passphrase opens every login in the vault. A mirror would love that.",
  "/audio/wren/m15-ext-q5-3.mp3":
    "[warm] It's not about where it works. It's about who's asking for it. Have another go.",
  "/audio/wren/m15-ext-q5-4.mp3":
    "[warm] It doesn't change by itself. That's why it's worth guarding. Have another go.",
};

// Screen tokens she says differently: "signin" alone was read as "sinan"
// (both transcribers heard it), so she is sent the words.
export const mission15extSay = {
  "com-signin.net": "com dash sign in dot net",
};
