/**
 * WREN's spoken scripts for the Case 001 extension ("The Copycat"),
 * separate from the on-screen text in app/explorers/extensions/case01.ts.
 * Same standard as mission01.mjs: one [tag] at the start by role, complete
 * sentences, and the SAME words as the screen
 * (scripts/check-wren-screen-sync.mjs 01ext).
 *
 * Record: node --env-file=.env.local scripts/generate-explorers-wren-mission.mjs 01ext --takes 3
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
};
