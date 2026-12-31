/**
 * Block 2 · Case 010 "The Voice", MIMIC ②, BLOCK FINALE, for THE PHONE runtime.
 *
 * Same framework (7 skills LEARN -> PRACTICE, blind boss, must-pass test). MIMIC's
 * last trick is a CLONED VOICE, so the signature is: a familiar voice is no longer
 * proof -> tells decay, so verify don't spot -> the FAMILY CODE WORD (the course's
 * single most valuable take-home) -> stay calm and run the protocol. Boss = "Caller
 * ID" (an urgent call in a voice you love). Ends the block: SECRET ceremony.
 *
 * Breadcrumb ③ (curriculum §8): the clone needs SCRAPED audio (PACKRAT) read from a
 * SCRIPT (GHOSTWRITER), three actors, one supply chain. Arc lives in the fiction.
 * Transfer: set the family code word this week.
 */

import type { PhoneCase } from "./case06";

export const case10Phone: PhoneCase = {
  id: "explorers-m10",
  caseNumber: "CASE 010",
  title: "The Voice",
  actor: "MIMIC",
  app: { name: "Ringer", accent: "#35C777", wall: "radial-gradient(130% 90% at 50% 0%, #0f2418 0%, #0a0d0a 62%)", kind: "call", theme: { backdrop: "ringer", matrix: ["#35C777", "#7AF0B0", "#1F9A5C"], accentHi: "#7AF0B0" } },
  recap: {
    text: "Previously on Cyber Explorers, SIREN played the long game, with weeks of trust before the real ask ever showed up. You learned to spot the pattern, even when it moves slowly. Today, your phone rings. The voice on the other end sounds exactly like someone you'd trust.",
    voice: "/audio/wren/m10p-recap.mp3",
  },
  open: [
    "This is the last case of the block, Agent, and MIMIC has saved his scariest trick for the end. He can clone a voice.",
    "This isn't a typed message. It's an actual voice. A few seconds of someone talking, grabbed from a video online, is enough for a machine to copy them. It could be your mum or your best friend. MIMIC can make their voice say anything.",
    "You'll learn seven skills to stay safe when you can't even trust your own ears. Then you'll face a boss and a test to earn your Secret clearance. This is the big one.",
  ],
  openVoice: [
    "/audio/wren/m10p-open-1.mp3",
    "/audio/wren/m10p-open-2.mp3",
    "/audio/wren/m10p-open-3.mp3",
  ],

  skills: [
    /* ============ SKILL 1 · The cloned voice ============ */
    {
      n: 1,
      title: "The cloned voice",
      goal: "A few seconds of audio can fake anyone's voice. Even someone you love.",
      who: "☎ Mum 💚",
      avatar: "M",
      tag: "CALL",
      sub: "incoming voice message",
      learn: [
        { t: "wren", text: "Here's the scariest trick of all. MIMIC can now clone a voice. A few seconds of someone talking, grabbed from a video or a voice note online, is enough for a machine to copy them exactly. It could be your mum, your best friend, or your brother. A scammer can make their voice say anything at all. So from this moment on, hearing a familiar voice is not proof it's really them.", voice: "/audio/wren/m10p-s1-learn.mp3" },
      ],
      practice: [
        {
          t: "tag",
          prompt: "Set the voice aside. Tap every part of what she's actually SAYING that's a tell.",
          segments: [
            { text: "hi sweetie " },
            { text: "it's mum", tellId: "claim" },
            { text: ", " },
            { text: "quick one", tellId: "rush" },
            { text: ", can you " },
            { text: "send me your bank code", tellId: "ask" },
            { text: "? " },
            { text: "i'll explain later", tellId: "deflect" },
            { text: ", love you x" },
          ],
          ok: "That's all four tagged. Saying it's Mum is the claim. Calling it a quick one is the rush. The bank code is the real ask, and promising to explain later dodges any question. The voice sounds right. Everything else about this message doesn't.",
          okVoice: "/audio/wren/m10p-s1-ok.mp3",
        },
        { t: "con", text: "[voice message] heyyy it's your best mate, my card's not working, can you send a fiver to this account? do it quick 🙏", ask: true },
        {
          t: "choose",
          prompt: "It's clearly your best friend's voice. How could a scammer even have it?",
          options: [
            { label: "From a few seconds of any video or voice note they've posted online", outcome: "good", then: [{ t: "wren", text: "Right. Your friend never had to send anyone their voice. A clip from any post is plenty. That's all a machine needs to copy them.", voice: "/audio/wren/m10p-s1-q2ok.mp3" }] },
            { label: "They couldn't, you'd need hours of your friend recorded", outcome: "bad", then: [{ t: "wren", text: "Nope. A few seconds is enough now, not hours. One short clip online can do it. Try again.", voice: "/audio/wren/m10p-s1-q2bad.mp3" }] },
            { label: "Only if your friend handed it over on purpose", outcome: "bad", then: [{ t: "wren", text: "They never had to hand it over. Anything they've posted can be grabbed by anyone, without them ever knowing. Try again.", voice: "/audio/wren/m10p-s1-q2bad2.mp3" }] },
          ],
        },
        {
          t: "choose",
          prompt: "A machine needs only a few seconds of talking to copy a voice. Whose voice is safe?",
          options: [
            { label: "Nobody's, anyone who has ever been recorded can be copied", outcome: "good", then: [{ t: "wren", text: "Exactly. If a voice exists as a recording anywhere, it can be cloned, even the voices of the people you love most. That's why the voice alone can never be your proof.", voice: "/audio/wren/m10p-s1-q3ok.mp3" }] },
            { label: "Only famous people with loads of videos are at risk", outcome: "bad", then: [{ t: "wren", text: "It's not just them. A short clip of anyone will do. Ordinary voices get cloned all the time. Try again.", voice: "/audio/wren/m10p-s1-q3bad.mp3" }] },
            { label: "Your family's voices are safe because they're private", outcome: "bad", then: [{ t: "wren", text: "One voice note or video from a family member is enough. Being family doesn't make a voice safe to trust. Try again.", voice: "/audio/wren/m10p-s1-q3bad2.mp3" }] },
          ],
        },
      ],
    },

    /* ============ SKILL 2 · Why tells decay ============ */
    {
      n: 2,
      title: "Why spotting won't save you",
      goal: "Deepfakes have tells today, but they're vanishing. Learn why spotting fails.",
      who: "☎ Unknown",
      avatar: "?",
      tag: "CALL",
      sub: "incoming voice message",
      learn: [
        { t: "wren", text: "Now, you might think you'll just learn to spot the fakes. And right now, deepfakes do have tells. A cloned voice can sound a bit flat, pause oddly, or struggle with big emotion. A fake video might blink strangely. But here's the trap. Those tells are vanishing, fast. Every month the fakes get better. So if your whole defence is spotting the tell, one day soon it simply won't work. We need something that lasts.", voice: "/audio/wren/m10p-s2-learn.mp3" },
      ],
      practice: [
        {
          t: "choose",
          prompt: "Deepfakes get harder to spot every single month. So what should your real defence be?",
          options: [
            { label: "Something that doesn't rely on spotting the fake at all", outcome: "good", then: [{ t: "wren", text: "Yes. You can't win a spotting contest against a machine that keeps improving. You'd lose eventually. So we stop playing that game entirely, and use a defence the fake can't beat, no matter how good it gets.", voice: "/audio/wren/m10p-s2-ok.mp3" }] },
            { label: "Just practise spotting the tells until you're an expert", outcome: "bad", then: [{ t: "wren", text: "Even an expert loses this race, because the tells you learn today are gone next month. You need a defence that doesn't depend on spotting at all. Try again.", voice: "/audio/wren/m10p-s2-bad.mp3" }] },
            { label: "Assume any video that looks good is real", outcome: "bad", then: [{ t: "wren", text: "That's the opposite of safe. Looking good is exactly what a deepfake does. Don't judge by how it looks. Try again.", voice: "/audio/wren/m10p-s2-bad2.mp3" }] },
          ],
        },
        { t: "con", text: "[voice message] it's grandad, i'm on video calling you right now, look, it's really my face, so send that money over", ask: true },
        {
          t: "choose",
          prompt: "The video looks a little glitchy but mostly convincing. Can you rely on catching those glitches?",
          options: [
            { label: "No, the glitches shrink every month, spotting is a losing race", outcome: "good", then: [{ t: "wren", text: "Right. What looks glitchy today looks perfect next month. If your whole defence is catching the glitch, you lose the second the fakes improve.", voice: "/audio/wren/m10p-s2-q2ok.mp3" }] },
            { label: "Yes, a real deepfake always glitches somewhere", outcome: "bad", then: [{ t: "wren", text: "Not for long. The glitches are vanishing fast. Soon a fake won't glitch at all. Try again.", voice: "/audio/wren/m10p-s2-q2bad.mp3" }] },
            { label: "Yes, if it doesn't glitch then it must be real", outcome: "bad", then: [{ t: "wren", text: "A smooth video isn't proof. That's exactly what a good deepfake looks like. Don't judge it by the glitches. Try again.", voice: "/audio/wren/m10p-s2-q2bad2.mp3" }] },
          ],
        },
        {
          t: "choose",
          prompt: "Your friend says he can always catch a fake by its weird blinking. Why is that risky?",
          options: [
            { label: "The tells he relies on are vanishing, soon there'll be none to catch", outcome: "good", then: [{ t: "wren", text: "Exactly. The blink and the odd pause are both disappearing, month by month. A defence built on tells has a very short shelf life.", voice: "/audio/wren/m10p-s2-q3ok.mp3" }] },
            { label: "It isn't risky, blinking always gives a fake away", outcome: "bad", then: [{ t: "wren", text: "It used to, but not for much longer. Betting on one tell is betting on a race you'll lose. Try again.", voice: "/audio/wren/m10p-s2-q3bad.mp3" }] },
            { label: "It's fine as long as he checks the blinking really carefully", outcome: "bad", then: [{ t: "wren", text: "Checking harder won't help once the tell is gone. You need a defence that doesn't depend on spotting at all. Try again.", voice: "/audio/wren/m10p-s2-q3bad2.mp3" }] },
          ],
        },
      ],
    },

    /* ============ SKILL 3 · Verify, don't spot ============ */
    {
      n: 3,
      title: "Verify, don't spot",
      goal: "Stop trying to spot the fake. Prove who it really is instead.",
      who: "☎ Brother",
      avatar: "B",
      tag: "CALL",
      sub: "incoming voice message",
      learn: [
        { t: "wren", text: "So here's the defence that lasts, and you already know it. Verify by source, not by how it looks or sounds. Don't fight a spot-the-fake contest against a machine, because you'll lose. Instead, prove who it really is in a different way. If Mum calls asking for something urgent, you hang up and call Mum back on her real number. The machine can fake her voice all day. It cannot answer her phone.", voice: "/audio/wren/m10p-s3-learn.mp3" },
      ],
      practice: [
        { t: "con", text: "[voice message] it's your brother, i'm really stuck, can you send me twenty quid right now?? please don't tell mum 😭", ask: true },
        {
          t: "choose",
          prompt: "You honestly can't tell if it's really him. What do you do?",
          options: [
            { label: "Hang up and call his real number to check", outcome: "good", then: [{ t: "wren", text: "That's it. A clone can copy his voice, but it can't pick up when you ring his actual phone. And if your real brother answers, confused, you've caught the fake. Verify the source, and ignore the voice.", voice: "/audio/wren/m10p-s3-ok.mp3" }] },
            { label: "Just send it, he sounds really scared", outcome: "bad", then: [{ t: "wren", text: "The fear is the weapon. It's there to rush you past checking. And asking you not to tell Mum is a huge flag. Never send it on the voice alone. Try again.", voice: "/audio/wren/m10p-s3-bad.mp3" }] },
            { label: "Ask the caller to prove it's really him", outcome: "bad", then: [{ t: "wren", text: "A clone will happily prove it in his exact voice, and that's the trap. Don't ask the caller. Check on a channel they can't fake. Try again.", voice: "/audio/wren/m10p-s3-bad2.mp3" }] },
          ],
        },
        { t: "con", text: "[voice message] hi it's your auntie, my phone broke so i'm on a new number, i'm a bit stuck and could really use some cash today", ask: true },
        {
          t: "choose",
          prompt: "She says her usual phone is broken. How do you check it's really her?",
          options: [
            { label: "Reach her a way she can't fake, like her real number or asking family", outcome: "good", then: [{ t: "wren", text: "That's it. A clone loves a broken-phone excuse, because it kills your check. So use a channel it can't touch, like her real number or someone who's with her.", voice: "/audio/wren/m10p-s3-q2ok.mp3" }] },
            { label: "Believe her, a broken phone explains the new number", outcome: "bad", then: [{ t: "wren", text: "That excuse is doing a lot of work. It exists to stop you checking. Verify another way before you trust it. Try again.", voice: "/audio/wren/m10p-s3-q2bad.mp3" }] },
            { label: "Ask this caller to prove she's really your auntie", outcome: "bad", then: [{ t: "wren", text: "A clone will prove it in her exact voice all day. Don't ask the caller. Check on a channel they can't fake. Try again.", voice: "/audio/wren/m10p-s3-q2bad2.mp3" }] },
          ],
        },
        {
          t: "choose",
          prompt: "A caller says: you can't call me back, my phone's dead, just trust my voice. What does that tell you?",
          options: [
            { label: "It's blocking the one check that works, that's a big red flag", outcome: "good", then: [{ t: "wren", text: "Spot on. The thing that would expose a clone is exactly the thing it's trying to stop you doing. That's your signal to verify, not to trust.", voice: "/audio/wren/m10p-s3-q3ok.mp3" }] },
            { label: "It's fair enough, a dead phone can't take a call", outcome: "bad", then: [{ t: "wren", text: "Maybe, but a real person can be reached some other way. Blocking every check is the flag here. Try again.", voice: "/audio/wren/m10p-s3-q3bad.mp3" }] },
            { label: "It means you should just listen to the voice more closely", outcome: "bad", then: [{ t: "wren", text: "Listening harder is spotting, and spotting loses. Verify the person on a channel they can't fake instead. Try again.", voice: "/audio/wren/m10p-s3-q3bad2.mp3" }] },
          ],
        },
      ],
    },

    /* ============ SKILL 4 · The family code word ============ */
    {
      n: 4,
      title: "The family code word",
      goal: "A secret word only your family knows. The most valuable thing in this course.",
      learn: [
        { t: "wren", text: "Here's one of the most valuable things in this whole course. It's a family code word, a secret word your family agrees together, and only you lot know it. Then, if anyone ever calls or messages in a panic, saying they're family and needing money or help fast, you ask for the code word. Real family knows it instantly. A cloned voice has no idea. It's out-of-band verification, made simple enough to use in a scary moment.", voice: "/audio/wren/m10p-s4-learn.mp3" },
      ],
      practice: [
        {
          t: "choose",
          prompt: "Which makes the BEST family code word?",
          options: [
            { label: "A random, silly word only your family shares, like 'purple walrus'", outcome: "good", then: [{ t: "wren", text: "Perfect. Random and silly means no scammer could ever guess it, and no clone could find it online. Your family will remember it, but a machine never will. That word is your family's superpower.", voice: "/audio/wren/m10p-s4-ok.mp3" }] },
            { label: "Your surname", outcome: "bad", then: [{ t: "wren", text: "Your surname is on a hundred forms and profiles, so anyone can find it. A code word has to be secret and unguessable. Try again.", voice: "/audio/wren/m10p-s4-bad.mp3" }] },
            { label: "The name of your street", outcome: "bad", then: [{ t: "wren", text: "Your street is public and easy to look up. The code word must be something only your family would ever know. Try again.", voice: "/audio/wren/m10p-s4-bad2.mp3" }] },
          ],
        },
        { t: "con", text: "[voice message] it's mum, i need you to move some money for me right now, i'll explain it all when i'm home", ask: true },
        {
          t: "choose",
          prompt: "Your family has agreed a code word. What do you do?",
          options: [
            { label: "Ask her to tell you the code word before you do anything", outcome: "good", then: [{ t: "wren", text: "Perfect. Real Mum says it straight back. A clone has no idea what it is. Ask one question, and the whole trick falls apart.", voice: "/audio/wren/m10p-s4-q2ok.mp3" }] },
            { label: "Skip the word, her voice is proof enough", outcome: "bad", then: [{ t: "wren", text: "The voice is the one thing a clone can copy. That's exactly why you have a code word, so use it. Try again.", voice: "/audio/wren/m10p-s4-q2bad.mp3" }] },
            { label: "Text her the code word so she can confirm it", outcome: "bad", then: [{ t: "wren", text: "Never send the word to them, because that hands it to a scammer. They say it to you, not the other way round. Try again.", voice: "/audio/wren/m10p-s4-q2bad2.mp3" }] },
          ],
        },
        {
          t: "choose",
          prompt: "Why does a code word beat even a perfect voice clone?",
          options: [
            { label: "Real family just knows the secret word, a clone was never told it", outcome: "good", then: [{ t: "wren", text: "Exactly. The clone can nail the voice but not the secret. The word is knowledge, and knowledge is the one thing it can't copy.", voice: "/audio/wren/m10p-s4-q3ok.mp3" }] },
            { label: "Because a clone physically can't say the word out loud", outcome: "bad", then: [{ t: "wren", text: "It can say any word. It just doesn't know the right one. It's about the secret, not the speaking. Try again.", voice: "/audio/wren/m10p-s4-q3bad.mp3" }] },
            { label: "Because the word makes your voice impossible to clone", outcome: "bad", then: [{ t: "wren", text: "A code word doesn't protect your voice. It proves the person. That's what beats the clone. Try again.", voice: "/audio/wren/m10p-s4-q3bad2.mp3" }] },
          ],
        },
      ],
    },

    /* ============ SKILL 5 · Predict the clone's ask ============ */
    {
      n: 5,
      title: "Predict the clone's ask",
      goal: "A cloned-voice emergency always drives at one thing. See it coming.",
      who: "☎ Mum 💚",
      avatar: "M",
      tag: "CALL",
      sub: "incoming voice message",
      learn: [
        { t: "wren", text: "Now predict what a cloned-voice emergency is really after. It's nearly always the same shape. There's a panic, then a rush, then money, a code or an action, right now, before you can think or check. The voice says it's in trouble, begs you not to tell anyone, and tells you to send it quick. So the second a familiar voice puts panic, urgency and a payment together, that's your cue, not to act, but to stop and verify.", voice: "/audio/wren/m10p-s5-learn.mp3" },
      ],
      practice: [
        { t: "con", text: "[voice message] oh my goodness it's mum, there's been an accident, i can't talk long, i just need you to, ", ask: true },
        {
          t: "choose",
          prompt: "A panicking familiar voice, cut short. What is it about to ask for?",
          options: [
            { label: "Money or a code, right now, before you can check", outcome: "good", then: [{ t: "wren", text: "You saw it coming. There's panic and no time, and it's steering straight at money or a code. Now that you've predicted the ask, it can't ambush you. You already know to stop and verify.", voice: "/audio/wren/m10p-s5-ok.mp3" }] },
            { label: "Nothing, just a normal catch-up call", outcome: "bad", then: [{ t: "wren", text: "Nobody opens a normal call by saying there's been an accident and they can't talk long. That's an emergency setup, and it's heading for an ask. Try again.", voice: "/audio/wren/m10p-s5-bad.mp3" }] },
            { label: "For you to relax and take your time", outcome: "bad", then: [{ t: "wren", text: "The whole point is the opposite. It wants to rush you so you can't check. It's about to demand something fast. Try again.", voice: "/audio/wren/m10p-s5-bad2.mp3" }] },
          ],
        },
        { t: "con", text: "[voice message] it's dad, don't ask questions, i need you to buy some gift cards and read me the numbers, be quick", ask: true },
        {
          t: "choose",
          prompt: "Where is this rushed call really heading?",
          options: [
            { label: "Straight at money, those gift card codes, before you can think", outcome: "good", then: [{ t: "wren", text: "You called it. Gift card numbers are just money in disguise, and telling you to be quick and not ask questions is the rush. It's the same shape every time.", voice: "/audio/wren/m10p-s5-q2ok.mp3" }] },
            { label: "Nowhere, dad just wants a quick favour", outcome: "bad", then: [{ t: "wren", text: "This favour is cash, in a rush, with no questions allowed. That's the ask, dressed up. Try again.", voice: "/audio/wren/m10p-s5-q2bad.mp3" }] },
            { label: "It wants you to slow down and check first", outcome: "bad", then: [{ t: "wren", text: "It's the opposite. This call is built to stop you checking, and it's steering hard at a payment. Try again.", voice: "/audio/wren/m10p-s5-q2bad2.mp3" }] },
          ],
        },
        {
          t: "choose",
          prompt: "A familiar voice opens with panic and there's no time. What have you learned to expect next?",
          options: [
            { label: "A demand for money, a code, or a quick action right now", outcome: "good", then: [{ t: "wren", text: "Exactly. First comes panic, then no time, then the ask. It's always that shape. Seeing it coming is what stops it working.", voice: "/audio/wren/m10p-s5-q3ok.mp3" }] },
            { label: "A calm, ordinary request you can take your time over", outcome: "bad", then: [{ t: "wren", text: "Panic and no time are never calm. Something urgent is about to be demanded. Try again.", voice: "/audio/wren/m10p-s5-q3bad.mp3" }] },
            { label: "A kind offer to help you out with something", outcome: "bad", then: [{ t: "wren", text: "This shape doesn't give. It takes. An ask is coming, not an offer. Try again.", voice: "/audio/wren/m10p-s5-q3bad2.mp3" }] },
          ],
        },
      ],
    },

    /* ============ SKILL 6 · Know MIMIC's play ============ */
    {
      n: 6,
      title: "Know MIMIC's play",
      goal: "Every voice-clone scam runs the same four moves, and it takes a whole team.",
      learn: [
        { t: "wren", text: "Here's MIMIC's voice play. It has four moves, always in order. First, he scrapes a few seconds of the voice from a video or voice note online. Second, he clones it with a machine. Third, he fakes an emergency in that voice. Fourth, he rushes you for money or a code before you can check. And notice this, Agent. To pull it off, MIMIC needed audio someone had scraped and a script someone had written. These villains are not working alone. Put that in your dossier.", voice: "/audio/wren/m10p-s6-learn.mp3" },
      ],
      practice: [
        {
          t: "choose",
          prompt: "Put MIMIC's voice-clone play in order:",
          options: [
            { label: "Scrape the voice → clone it → fake an emergency → rush you for money", outcome: "good", then: [{ t: "wren", text: "That's the play. It goes scrape, clone, panic, rush. And remember, the scraped audio and the script mean MIMIC has help. That's six villains and one supply chain. The dossier's filling in.", voice: "/audio/wren/m10p-s6-ok.mp3" }] },
            { label: "Fake an emergency → scrape the voice → rush you → clone it", outcome: "bad", then: [{ t: "wren", text: "MIMIC can't fake an emergency in a voice he hasn't cloned yet. Scraping the voice comes first. Try again.", voice: "/audio/wren/m10p-s6-bad.mp3" }] },
            { label: "Clone it → scrape the voice → rush you → fake an emergency", outcome: "bad", then: [{ t: "wren", text: "You can't clone a voice before you've scraped it. Getting the audio is always move one. Try again.", voice: "/audio/wren/m10p-s6-bad2.mp3" }] },
          ],
        },
        { t: "con", text: "[voice message] it's mum, send the money now, there's no time to explain!!", ask: true },
        {
          t: "choose",
          prompt: "Which move of MIMIC's play is this message?",
          options: [
            { label: "The last move, the rush, after the voice was scraped and cloned", outcome: "good", then: [{ t: "wren", text: "Right. By the time you hear the panic, the scraping and cloning have already happened offstage. This is move four, the push.", voice: "/audio/wren/m10p-s6-q2ok.mp3" }] },
            { label: "The first move, scraping the voice", outcome: "bad", then: [{ t: "wren", text: "Scraping happened quietly, long before this call. What you're hearing is the final rush. Try again.", voice: "/audio/wren/m10p-s6-q2bad.mp3" }] },
            { label: "It's not part of the play at all", outcome: "bad", then: [{ t: "wren", text: "It's the whole point of the play, the rush for money. That's move four. Try again.", voice: "/audio/wren/m10p-s6-q2bad2.mp3" }] },
          ],
        },
        {
          t: "choose",
          prompt: "MIMIC pulled this off with scraped audio and a written script. What does that tell you?",
          options: [
            { label: "MIMIC isn't working alone, other villains supplied the pieces", outcome: "good", then: [{ t: "wren", text: "Exactly. Someone scraped the audio, and someone wrote the script. It's a supply chain, and it goes straight in your dossier.", voice: "/audio/wren/m10p-s6-q3ok.mp3" }] },
            { label: "MIMIC did every part of it single-handedly", outcome: "bad", then: [{ t: "wren", text: "The scraped audio and the script came from others. MIMIC had help. Try again.", voice: "/audio/wren/m10p-s6-q3bad.mp3" }] },
            { label: "The audio and script don't matter to the scam", outcome: "bad", then: [{ t: "wren", text: "They're the fuel for the whole thing, and they show MIMIC has a team. That matters a lot. Try again.", voice: "/audio/wren/m10p-s6-q3bad2.mp3" }] },
          ],
        },
      ],
    },

    /* ============ SKILL 7 · Stay calm, run the protocol ============ */
    {
      n: 7,
      title: "Stay calm, run the protocol",
      goal: "A fake emergency is built to panic you. Slow down and run your steps.",
      learn: [
        { t: "wren", text: "This is the last skill of the block. A fake emergency is designed to panic you, because a panicking brain doesn't check. So the skill is to slow down on purpose. Take a breath. Hang up if you need to. Call back on the number you already know. Ask for the code word. And always get a trusted adult involved. Here's the calming truth. A real emergency survives a two-minute check. A scam does not.", voice: "/audio/wren/m10p-s7-learn.mp3" },
      ],
      practice: [
        {
          t: "choose",
          prompt: "A voice exactly like your mum's calls in a panic, needing money sent NOW. What's the play?",
          options: [
            { label: "Stay calm, hang up, call her real number, and tell an adult", outcome: "good", then: [{ t: "wren", text: "Perfect. You slowed down, went to the number you trust, and looped in an adult. If it's real, Mum's fine and grateful you checked. If it's a clone, you just beat it cold. That's the whole protocol.", voice: "/audio/wren/m10p-s7-ok.mp3" }] },
            { label: "Send the money, she sounds terrified", outcome: "bad", then: [{ t: "wren", text: "The terror is the trick. It's built to switch off your checking. Real Mum survives a two-minute call-back. Don't send on the voice alone. Try again.", voice: "/audio/wren/m10p-s7-bad.mp3" }] },
            { label: "Stay on the line and do exactly what she says", outcome: "bad", then: [{ t: "wren", text: "Staying on their line is staying in their control. Hang up, call the real number, and tell an adult. That's what beats a clone. Try again.", voice: "/audio/wren/m10p-s7-bad2.mp3" }] },
          ],
        },
        { t: "con", text: "[voice message] it's your sister, i'm in real trouble, stay on the phone with me and whatever you do don't hang up", ask: true },
        {
          t: "choose",
          prompt: "The caller begs you to stay on the line. Why is hanging up still the right move?",
          options: [
            { label: "Staying on their line keeps you in their control, hang up and call back", outcome: "good", then: [{ t: "wren", text: "Exactly. As long as you're on their call, they're steering you. Hang up, ring the number you know, and you take control back.", voice: "/audio/wren/m10p-s7-q2ok.mp3" }] },
            { label: "You shouldn't hang up, that would be rude to your sister", outcome: "bad", then: [{ t: "wren", text: "If it's really her, she'll completely understand a call-back. Begging you not to hang up is the trap, not manners. Try again.", voice: "/audio/wren/m10p-s7-q2bad.mp3" }] },
            { label: "Just stay on and do whatever she asks", outcome: "bad", then: [{ t: "wren", text: "Staying on the line is staying under their control. Hang up and verify. That's the play. Try again.", voice: "/audio/wren/m10p-s7-q2bad2.mp3" }] },
          ],
        },
        {
          t: "choose",
          prompt: "You feel bad about checking in case it's a real emergency. What's the calming truth?",
          options: [
            { label: "A real emergency survives a two-minute check, a scam does not", outcome: "good", then: [{ t: "wren", text: "That's the one to remember. Checking never hurts a real emergency, but it stops a scam cold. So you can always take the two minutes.", voice: "/audio/wren/m10p-s7-q3ok.mp3" }] },
            { label: "A real emergency can't wait two minutes, so just send it", outcome: "bad", then: [{ t: "wren", text: "Real help survives a quick call-back just fine. That pressure to act right now is the scam talking. Try again.", voice: "/audio/wren/m10p-s7-q3bad.mp3" }] },
            { label: "Checking always makes a real emergency worse", outcome: "bad", then: [{ t: "wren", text: "It doesn't. A real one holds up to a check. Slowing down only ever costs the scammer. Try again.", voice: "/audio/wren/m10p-s7-q3bad2.mp3" }] },
          ],
        },
      ],
    },
  ],

  /* ================= BOSS · "Caller ID" (blind, no coaching) ================= */
  boss: {
    title: "Caller ID",
    who: "☎ Mum 💚",
    avatar: "M",
    tag: "INCOMING CALL",
    sub: "...or is it?",
    intro: "This is it, Agent, the last case of the block. Your phone's ringing, and it's a voice you love, in a real panic. Everything in you will want to just help. But you know the trick now. Stay calm, run your protocol, and don't let a machine wearing a voice rush you. Answer it.",
    introVoice: "/audio/wren/m10p-boss-intro.mp3",
    phases: [
      {
        name: "Answer the call",
        steps: [
          { t: "con", text: "[Mum's voice, panicking] sweetheart it's mum, listen, i've had a car accident and i need money transferred right now to sort it 😭" },
          { t: "con", text: "[Mum's voice] please don't tell your dad, he'll worry, just do it quickly for me okay? 😭", delay: 1100 },
        ],
      },
      {
        name: "Don't panic, verify",
        steps: [
          {
            t: "choose",
            prompt: "It sounds exactly like her, and she's terrified. What's your first move?",
            options: [
              { label: "Stay calm and ask for the family code word", outcome: "good" },
              { label: "Send the money right away, she's in an accident", outcome: "bad", then: [{ t: "con", text: "[Mum's voice] hurry sweetheart, please!! 😭", delay: 800 }] },
              { label: "Keep listening and do whatever she says", outcome: "bad", then: [{ t: "con", text: "[Mum's voice] just send it, quickly!! 😭", delay: 800 }] },
            ],
          },
          { t: "con", text: "[Mum's voice] what?? code word?? there's no TIME for that, just send the money NOW!!", delay: 1100 },
        ],
      },
      {
        name: "Confirm, and act",
        steps: [
          {
            t: "flip",
            prompt: "The last call of the block. Decide, then flip the card to see who's really on the line.",
            you: {
              kind: "choice",
              label: "The caller can't give the code word",
              prompt: "She can't give the code word, and she's rushing you harder. Now what?",
              options: [
                { label: "Hang up, call Mum's real number, and tell a trusted adult", outcome: "good" },
                { label: "Send it anyway, just in case it's really her", outcome: "bad" },
                { label: "Argue with the caller about the code word", outcome: "bad" },
              ],
            },
            them: {
              label: "The caller",
              whenGood: "LINE DEAD · you call the real Mum yourself · she's fine, never called",
              whenBad: "MONEY SENT · 'yes!! quickly!!' · the clone banks it and hangs up",
            },
          },
        ],
      },
    ],
    win: "That was a perfect run, and what a way to finish the block. You heard a voice that sounded exactly like your mum, with what sounded like a real emergency and real panic. And you didn't send a thing. You stayed calm, you asked for the code word, and when the clone couldn't give it, you hung up and called your real mum. A machine can fake a voice. It can never answer her phone, or know your family's secret word. You just beat the scariest trick MIMIC has.",
    winVoice: "/audio/wren/m10p-boss-win.mp3",
  },

  /* ================= TEST · "Prove it" (blind, must-pass) ================= */
  test: {
    intro: "There's one last thing before I close the case and give you your Secret clearance, and that's the test. It's a fresh set with no hints, and you'll need most of them right. This earns your promotion, so take your time and think. Ready?",
    introVoice: "/audio/wren/m10p-test-intro.mp3",
    passVoice: "/audio/wren/m10p-test-pass.mp3",
    failVoice: "/audio/wren/m10p-test-fail.mp3",
    pass: 11,
    questions: [
      {
        scenario: "You get a voice message that sounds exactly like your mum, asking for a bank code.",
        ask: "Does the familiar voice prove it's really her?",
        options: [
          { label: "No, a voice can be cloned from a few seconds of audio", correct: true },
          { label: "Yes, you'd always know your own mum's voice anywhere" },
          { label: "Yes, a machine can't copy the way a real person talks" },
        ],
      },
      {
        scenario: "Deepfakes have small tells today, but they get better every month.",
        ask: "What should your real defence be?",
        options: [
          { label: "One that doesn't depend on spotting the fake at all", correct: true },
          { label: "Practise spotting the tells until you're an expert at it" },
          { label: "Trust any video or voice that looks and sounds convincing" },
        ],
      },
      {
        scenario: "A panicked voice that sounds just like your brother asks you to send money now.",
        ask: "What's the safest move?",
        options: [
          { label: "Hang up and call his real number to check", correct: true },
          { label: "Send it and check later, he sounds scared" },
          { label: "Stay on and ask the caller to prove it's him" },
        ],
      },
      {
        scenario: "Your family wants a code word to catch fake-emergency calls.",
        ask: "Which is best?",
        options: [
          { label: "A random, silly word only your family knows", correct: true },
          { label: "Your surname, since the whole family shares it" },
          { label: "Your street name, every one of you knows it" },
        ],
      },
      {
        scenario: "A familiar voice calls in a panic: \"there's been an accident, I can't talk long...\"",
        ask: "What's it about to ask for?",
        options: [
          { label: "Money or a code, right now, before you can check", correct: true },
          { label: "Nothing, just a normal catch-up chat about the day" },
          { label: "For you to slow down, take your time and think" },
        ],
      },
      {
        scenario: "A voice exactly like your mum's demands money sent immediately.",
        ask: "What do you do?",
        options: [
          { label: "Stay calm, hang up, call her real number, tell an adult", correct: true },
          { label: "Send it fast, she sounds terrified and needs you right now" },
          { label: "Stay on the line, keep calm, and do just as she says" },
        ],
      },
      {
        scenario: "You post a quick video of yourself singing, just a few seconds long, on a public account.",
        ask: "Could that tiny clip ever be a problem?",
        options: [
          { label: "No, a clip that short is far too small for a machine to copy" },
          { label: "Yes, a few seconds is enough for a machine to clone a voice", correct: true },
          { label: "No, only grown-ups' voices can be cloned, not children's" },
        ],
      },
      {
        scenario: "A new phone app promises it can automatically flag every fake voice for you.",
        ask: "Can you count on it to keep you safe for good?",
        options: [
          { label: "Yes, once an app spots fakes you'll never have to check again" },
          { label: "Yes, an app will always be cleverer than the scammers are" },
          { label: "No, the fakes keep improving, spotting them is a losing race", correct: true },
        ],
      },
      {
        scenario: "Your dad's voice calls from a number you don't recognise, saying he borrowed a stranger's phone and needs your help fast.",
        ask: "How do you confirm it's really him?",
        options: [
          { label: "Hang up and reach him on the number you already have for him", correct: true },
          { label: "Trust it, the borrowed-phone story explains the strange number" },
          { label: "Ask the caller what your dad looks like and where he works" },
        ],
      },
      {
        scenario: "A caller who sounds just like your gran says, \"Remind me what our family code word is, I've forgotten it.\"",
        ask: "What do you do?",
        options: [
          { label: "Tell her the word, she's family and she's just forgotten" },
          { label: "Refuse, you never tell a caller the word, they tell you", correct: true },
          { label: "Give her a small hint, just enough to jog her memory" },
        ],
      },
      {
        scenario: "A voice like your sister's calls in tears, saying she's locked out of her account and needs you to read her the code that just texted your phone.",
        ask: "What's really going on here?",
        options: [
          { label: "Nothing odd, she's locked out and just needs a quick favour" },
          { label: "She wants you to slow down, take care and think it through" },
          { label: "It's panic, then a grab for a code before you can check", correct: true },
        ],
      },
      {
        scenario: "You wonder how a scammer ever got hold of your uncle's voice in the first place.",
        ask: "Which move of MIMIC's play answers that?",
        options: [
          { label: "The last move, rushing you for money before you can check" },
          { label: "The first move, scraping his voice from a post online", correct: true },
          { label: "None, the machine just invents a voice out of nowhere" },
        ],
      },
      {
        scenario: "MIMIC brags that he built the whole voice scam completely by himself.",
        ask: "Why don't you believe him?",
        options: [
          { label: "He needed scraped audio and a written script from others", correct: true },
          { label: "You do believe him, one villain can easily do every part" },
          { label: "The audio and the script he used don't really matter at all" },
        ],
      },
      {
        scenario: "A panic call in your cousin's voice comes through while you're home alone and feeling scared.",
        ask: "What's the safest first thing to do?",
        options: [
          { label: "Handle it yourself quickly and quietly, so nobody worries" },
          { label: "Do whatever the caller says, since there's no one else around" },
          { label: "Take a breath, don't act on it, and get a trusted adult", correct: true },
        ],
      },
    ],
  },

  debrief: {
    title: "You've earned your Secret clearance.",
    titleVoice: "/audio/wren/m10p-debrief.mp3",
    lines: [
      "You've cleared the whole Human Factor block. Seven skills, a cloned-voice emergency, and a test, and not even your own ears could fool you.",
      "You learned that a voice is no longer proof, that spotting fakes is a losing race, and that the answer is to verify the person, not judge the media.",
      "And you now hold the course's most valuable tool: the family code word, a secret only your family knows, that no machine can ever fake.",
    ],
    move:
      "Set your family code word this week. Sit everyone down, pick one silly, random word together, and agree the rule: any panic call asking for money or help, you ask for the word first. It's five minutes that could save your whole family a fortune, and a fright.",
  },
};
