/**
 * Block 2 · Case 009 "The Long Game", SIREN ③, for THE PHONE runtime.
 *
 * Same framework (7 skills LEARN -> PRACTICE, blind boss, must-pass test); a
 * different game (§0). SIREN's masterpiece is the weeks-long con, so the signature
 * is TRACE: lay the whole con on a timeline (contact -> warmth -> gift -> the turn
 * -> the ask -> the squeeze), find the moment it turns, and exit without shame.
 * Boss = "The Collector". Curriculum row M09: scams-are-a-business / trust-farming
 * + sunk-cost / exit skills.
 *
 * SAFEGUARDING (curriculum §5 M09 + §11, BINDING): the blackmail-abstract rule
 * (skill 7 + boss/test) is stated ABSTRACTLY only, never depicted, no imagery, no
 * romantic or sexual framing, and always exits to a trusted adult with "you are
 * not in trouble, it is not your fault." Needs RSHE/safeguarding sign-off before
 * market.
 */

import type { PhoneCase } from "./case06";

export const case09Phone: PhoneCase = {
  id: "explorers-m09",
  caseNumber: "CASE 009",
  title: "The Long Game",
  actor: "SIREN",
  app: { name: "Bond", accent: "#FFB13D", wall: "radial-gradient(130% 90% at 50% 0%, #2a2110 0%, #0d0c0a 62%)", kind: "gamechat", theme: { backdrop: "bond", matrix: ["#FFB13D", "#FFD27A", "#FF9A3D"], accentHi: "#FFD27A" } },
  recap: {
    text: "Previously on Cyber Explorers, GHOSTWRITER used AI to write you a flawless message, with no mistakes to catch and no clumsy tells. You learned that perfect writing isn't proof of anything. In today's case, someone has been messaging you for weeks, slowly and patiently, and all on purpose.",
    voice: "/audio/wren/m09p-recap.mp3",
  },
  open: [
    "This is our toughest case yet, Agent. SIREN is back, and this time there's no rush and no quick trick. This is the long con.",
    "SIREN doesn't want your password today. She spends weeks being your best friend, so that one day, when the ask finally comes, saying no feels impossible.",
    "You'll learn seven skills to see a con that plays out over weeks, then face a boss and a test. Learn these, and no amount of patience can trap you.",
  ],
  openVoice: [
    "/audio/wren/m09p-open-1.mp3",
    "/audio/wren/m09p-open-2.mp3",
    "/audio/wren/m09p-open-3.mp3",
  ],

  skills: [
    /* ============ SKILL 1 · Scams are a business ============ */
    {
      n: 1,
      title: "Scams are a business",
      goal: "A scammer runs a factory, not a friendship. That's good news for you.",
      who: "Jamie ⭐",
      avatar: "J",
      tag: "NEW",
      sub: "added you 3 weeks ago",
      learn: [
        { t: "wren", text: "This is SIREN's masterpiece, and it starts with something that'll actually make you feel better. Scams are a business. A scammer isn't obsessed with you. They're running a factory, messaging thousands of people at once and hoping a handful say yes. So when a special connection feels aimed right at you, remember that you're just one of thousands. And that means it was never personal, and never your fault.", voice: "/audio/wren/m09p-s1-learn.mp3" },
      ],
      practice: [
        { t: "con", text: "i've never clicked with anyone the way i click with you. it's like we were meant to be friends 💫" },
        {
          t: "choose",
          prompt: "It feels like a one-in-a-million connection. What's the truth?",
          options: [
            { label: "You're one of thousands they message the same way", outcome: "good", then: [{ t: "wren", text: "Exactly. That line isn't written for you. It's copied and pasted to thousands, tweaked with a name. Knowing that takes all its power away. It was never special, and it was never about you.", voice: "/audio/wren/m09p-s1-ok.mp3" }] },
            { label: "You must be really special to them", outcome: "bad", then: [{ t: "wren", text: "That's exactly what they need you to think. A business doesn't have favourites. It has targets. Try again.", voice: "/audio/wren/m09p-s1-bad.mp3" }] },
            { label: "It's a genuine one-in-a-million bond", outcome: "bad", then: [{ t: "wren", text: "A genuine bond takes real, slow time, not a scripted line in week one. This is a factory, not a friendship. Try again.", voice: "/audio/wren/m09p-s1-bad2.mp3" }] },
          ],
        },
        { t: "con", text: "omg we like ALL the same stuff, this is so rare 😭 i feel like i finally found my person", ask: true },
        {
          t: "choose",
          prompt: "That 'we're so alike' feeling. What's the business trick here?",
          options: [
            { label: "They scatter that line to thousands, someone always bites", outcome: "good", then: [{ t: "wren", text: "Right. That line gets copied to thousands, and it only takes a few to believe it. Your shared interests were a guess, not fate.", voice: "/audio/wren/m09p-s1-q2ok.mp3" }] },
            { label: "You two genuinely have loads in common", outcome: "bad", then: [{ t: "wren", text: "This is week one, and they're a stranger. That is a script fishing for a match, not a real bond. Try again.", voice: "/audio/wren/m09p-s1-q2bad.mp3" }] },
            { label: "It means they picked you specially", outcome: "bad", then: [{ t: "wren", text: "A factory has no favourites, only targets. They message thousands the exact same way. Try again.", voice: "/audio/wren/m09p-s1-q2bad2.mp3" }] },
          ],
        },
        {
          t: "choose",
          prompt: "Why is 'a scam is a business' actually good news for you?",
          options: [
            { label: "It's not personal, so it's never your fault and easy to walk away", outcome: "good", then: [{ t: "wren", text: "Exactly. A factory was never about you, so getting targeted is never your fault, and walking away is easy.", voice: "/audio/wren/m09p-s1-q3ok.mp3" }] },
            { label: "It means they'll get bored and leave you alone soon", outcome: "bad", then: [{ t: "wren", text: "A business chases every lead, and it won't quit on its own. You have to be the one to walk. Try again.", voice: "/audio/wren/m09p-s1-q3bad.mp3" }] },
            { label: "It means the scammer must be really rich", outcome: "bad", then: [{ t: "wren", text: "Whether they're rich doesn't matter. What matters is that it's a business, not a bond. Try again.", voice: "/audio/wren/m09p-s1-q3bad2.mp3" }] },
          ],
        },
      ],
    },

    /* ============ SKILL 2 · Trust-farming ============ */
    {
      n: 2,
      title: "Trust-farming",
      goal: "The long con grows trust like a crop, to harvest later. Learn to spot it.",
      who: "Jamie ⭐",
      avatar: "J",
      tag: "NEW",
      sub: "added you 3 weeks ago",
      learn: [
        { t: "wren", text: "Here's why it's called farming. A scammer plants trust and grows it, slowly. They send little gifts, spend weeks being lovely, remember your birthday, and ask for nothing at all. It feels like a real friendship blooming. But a farmer doesn't grow a crop to admire it. They grow it to harvest it. All that kindness is being saved up, to cash in later.", voice: "/audio/wren/m09p-s2-learn.mp3" },
      ],
      practice: [
        { t: "con", text: "sent you 500 robux 🎁 no reason, just felt like treating my fave person. you deserve nice things x" },
        {
          t: "choose",
          prompt: "A new online friend gives you gifts and asks for nothing back. What's really happening?",
          options: [
            { label: "Trust is being farmed, to cash in later", outcome: "good", then: [{ t: "wren", text: "That's it. A free gift from someone you've never met isn't kindness. It's an investment. They're building up how much you feel you owe them, ready to spend it on the day they ask.", voice: "/audio/wren/m09p-s2-ok.mp3" }] },
            { label: "They're just a really generous person", outcome: "bad", then: [{ t: "wren", text: "Strangers online don't send money to be generous. They send it to build a debt. That gift has a string on it. Try again.", voice: "/audio/wren/m09p-s2-bad.mp3" }] },
            { label: "It would be rude to be suspicious of a gift", outcome: "bad", then: [{ t: "wren", text: "It's never rude to be careful. A real friend wouldn't mind, and a farmer is counting on you feeling exactly that guilt. Try again.", voice: "/audio/wren/m09p-s2-bad2.mp3" }] },
          ],
        },
        { t: "con", text: "topped up your account again 😊 don't even mention it, i just like knowing you're happy x", ask: true },
        {
          t: "choose",
          prompt: "Second gift, and still no ask. What is really being built?",
          options: [
            { label: "A debt, so you feel you owe them when the ask comes", outcome: "good", then: [{ t: "wren", text: "That's it. Two gifts with zero asks means an investment is growing. The bigger the debt feels, the harder the future ask is to refuse.", voice: "/audio/wren/m09p-s2-q2ok.mp3" }] },
            { label: "A real, caring friendship", outcome: "bad", then: [{ t: "wren", text: "A real friend you've never met doesn't buy your trust with top-ups. That's a farmer feeding a crop. Try again.", voice: "/audio/wren/m09p-s2-q2bad.mp3" }] },
            { label: "Nothing, some people are just kind", outcome: "bad", then: [{ t: "wren", text: "Strangers online don't spend money to be kind. They spend it to build a debt. Try again.", voice: "/audio/wren/m09p-s2-q2bad2.mp3" }] },
          ],
        },
        {
          t: "choose",
          prompt: "An online friend sends you a birthday present. A grown-up asks about it. What's the safe move?",
          options: [
            { label: "Tell the trusted adult about the gift and where it came from", outcome: "good", then: [{ t: "wren", text: "Perfect. Telling a trusted adult about gifts from online strangers is exactly right. They can help you see the string attached.", voice: "/audio/wren/m09p-s2-q3ok.mp3" }] },
            { label: "Keep it quiet so the gift isn't taken away", outcome: "bad", then: [{ t: "wren", text: "A gift you have to hide is a warning sign. Tell a trusted adult, because a real gift has nothing to keep secret. Try again.", voice: "/audio/wren/m09p-s2-q3bad.mp3" }] },
            { label: "Send an even bigger gift back to be fair", outcome: "bad", then: [{ t: "wren", text: "That just deepens the debt they're farming. Don't repay them. Tell a trusted adult instead. Try again.", voice: "/audio/wren/m09p-s2-q3bad2.mp3" }] },
          ],
        },
      ],
    },

    /* ============ SKILL 3 · The sunk-cost trap ============ */
    {
      n: 3,
      title: "The sunk-cost trap",
      goal: "'You've come this far' is a trap. Learn to see straight through it.",
      who: "Jamie ⭐",
      avatar: "J",
      tag: "NEW",
      sub: "added you 3 weeks ago",
      learn: [
        { t: "wren", text: "Now here's the trap that keeps you stuck. Once you've spent weeks talking, and once you feel invested, the scammer turns it against you. They remind you of everything you've shared, and tell you that you've come this far. It makes leaving feel like a waste, like you'd be throwing it all away. But here's the truth. The time you already spent is gone either way. Staying to protect it just loses you more. You can walk away at any point, no matter how far in you are.", voice: "/audio/wren/m09p-s3-learn.mp3" },
      ],
      practice: [
        { t: "con", text: "wow. after everything we've been through, you'd really just walk away now? i thought i mattered to you 😔" },
        {
          t: "choose",
          prompt: "What is that message actually doing?",
          options: [
            { label: "The sunk-cost trap, making leaving feel wasteful", outcome: "good", then: [{ t: "wren", text: "Exactly. It's using the weeks you've spent as a chain. But those weeks are gone whether you stay or go, and staying only costs you more. Guilt is not a reason to keep going. You can leave right now.", voice: "/audio/wren/m09p-s3-ok.mp3" }] },
            { label: "A fair point, you have put a lot in", outcome: "bad", then: [{ t: "wren", text: "It feels fair, and that's the trick. Time already spent can't be saved by spending more. That's the whole trap. Try again.", voice: "/audio/wren/m09p-s3-bad.mp3" }] },
            { label: "Proof that they really do care", outcome: "bad", then: [{ t: "wren", text: "Someone who cares lets you leave freely. Guilt-tripping you to stay is a con protecting its investment. Try again.", voice: "/audio/wren/m09p-s3-bad2.mp3" }] },
          ],
        },
        { t: "con", text: "we've been talking for two whole months now, you can't just throw all that away over one little favour 😔", ask: true },
        {
          t: "choose",
          prompt: "What is that guilt trip actually doing?",
          options: [
            { label: "Using the time you've spent as a chain to keep you stuck", outcome: "good", then: [{ t: "wren", text: "Exactly. Those two months are spent whether you stay or go. Guilt is the chain, and you can snap it any time.", voice: "/audio/wren/m09p-s3-q2ok.mp3" }] },
            { label: "Making a fair point about your friendship", outcome: "bad", then: [{ t: "wren", text: "It feels fair, and that's the trap. Time already gone can't be saved by giving them more. Try again.", voice: "/audio/wren/m09p-s3-q2bad.mp3" }] },
            { label: "Showing they truly value you", outcome: "bad", then: [{ t: "wren", text: "Someone who valued you would let you leave freely, not guilt you into staying. Try again.", voice: "/audio/wren/m09p-s3-q2bad2.mp3" }] },
          ],
        },
        {
          t: "choose",
          prompt: "You feel bad quitting because of all the weeks you put in. What's the truth about those weeks?",
          options: [
            { label: "They're already gone, and staying only costs you more", outcome: "good", then: [{ t: "wren", text: "Right. Spent time can't be un-spent, and staying to protect it just loses you more. Walk away, and if you're unsure, tell a trusted adult.", voice: "/audio/wren/m09p-s3-q3ok.mp3" }] },
            { label: "You can win them back by carrying on", outcome: "bad", then: [{ t: "wren", text: "You can't win back spent time by spending more. That's the whole trap. Try again.", voice: "/audio/wren/m09p-s3-q3bad.mp3" }] },
            { label: "They'd all be wasted if you leave now", outcome: "bad", then: [{ t: "wren", text: "They're already gone either way, so leaving wastes nothing extra. Staying does. Try again.", voice: "/audio/wren/m09p-s3-q3bad2.mp3" }] },
          ],
        },
      ],
    },

    /* ============ SKILL 4 · Trace the timeline ============ */
    {
      n: 4,
      title: "Trace the timeline",
      goal: "Lay a weeks-long con out on a timeline, so its shape can't hide.",
      learn: [
        { t: "wren", text: "Your signature tool for this case is TRACE, which means laying the whole con out on a timeline. A long con almost always runs through the same stages, in order. First comes contact, then warmth, then a gift. After that come the turn, the ask, and the squeeze. When you can see all six laid out at once, the friendly bits stop looking friendly. They start to look like a plan.", voice: "/audio/wren/m09p-s4-learn.mp3" },
      ],
      practice: [
        {
          t: "choose",
          prompt: "Put a long con's timeline in the order it always runs:",
          options: [
            { label: "Contact → warmth → a gift → the turn → the ask → the squeeze", outcome: "good", then: [{ t: "wren", text: "That's the shape of every long con. It goes contact, warmth, gift, turn, ask, and squeeze. Once you can see the whole timeline, you can spot exactly where you are on it, and get off before the ask.", voice: "/audio/wren/m09p-s4-ok.mp3" }] },
            { label: "The ask → the squeeze → contact → warmth → a gift → the turn", outcome: "bad", then: [{ t: "wren", text: "No con leads with the ask, because you'd say no instantly. It has to build all that trust first. Contact comes first. Try again.", voice: "/audio/wren/m09p-s4-bad.mp3" }] },
            { label: "Warmth → contact → the turn → a gift → the squeeze → the ask", outcome: "bad", then: [{ t: "wren", text: "There's no warmth before contact, because they have to reach you first. And the ask comes near the end, not before the gift. Try again.", voice: "/audio/wren/m09p-s4-bad2.mp3" }] },
          ],
        },
        { t: "con", text: "hiii i saw your comment and you seem really cool, wanna be friends? 😊", ask: true },
        {
          t: "choose",
          prompt: "On the con timeline, which stage is this message?",
          options: [
            { label: "Contact, the very first stage", outcome: "good", then: [{ t: "wren", text: "Yes. A friendly hello is contact, stage one. Warmth comes next, then the gift, then the turn. Now you know where you are.", voice: "/audio/wren/m09p-s4-q2ok.mp3" }] },
            { label: "The turn, where it starts taking", outcome: "bad", then: [{ t: "wren", text: "Nothing's been taken yet. This is just the opener. The turn comes later, after warmth and a gift. Try again.", voice: "/audio/wren/m09p-s4-q2bad.mp3" }] },
            { label: "The squeeze, the final pressure", outcome: "bad", then: [{ t: "wren", text: "The squeeze is the last, heaviest push. This is the very first hello. Try again.", voice: "/audio/wren/m09p-s4-q2bad2.mp3" }] },
          ],
        },
        {
          t: "choose",
          prompt: "Why does laying a con out on a timeline help you so much?",
          options: [
            { label: "You can see where you are and get off before the ask", outcome: "good", then: [{ t: "wren", text: "Exactly. See the whole shape and you can spot your place on it, then step off before the ask ever lands.", voice: "/audio/wren/m09p-s4-q3ok.mp3" }] },
            { label: "It makes the friendship feel more real", outcome: "bad", then: [{ t: "wren", text: "A timeline does the opposite. It shows the friendly bits are a plan. Try again.", voice: "/audio/wren/m09p-s4-q3bad.mp3" }] },
            { label: "It proves the person is trustworthy", outcome: "bad", then: [{ t: "wren", text: "It shows the opposite. The warmth is staged to lead somewhere. Try again.", voice: "/audio/wren/m09p-s4-q3bad2.mp3" }] },
          ],
        },
      ],
    },

    /* ============ SKILL 5 · Spot the turn ============ */
    {
      n: 5,
      title: "Spot the turn",
      goal: "Every long con has one moment it flips from giving to taking. Find it.",
      learn: [
        { t: "wren", text: "Somewhere in every long con is the turn, the exact moment it flips from giving to taking. Up to then, they give you attention, gifts, and warmth. After it, they take money, codes, and favours. The turn is usually gentle, wrapped in the friendship so you barely feel it. But once you can spot the turn, you can leave the very second it happens.", voice: "/audio/wren/m09p-s5-learn.mp3" },
      ],
      practice: [
        {
          t: "tag",
          prompt: "Tap the one message that's THE turn, from giving to taking.",
          segments: [
            { text: "Week 1: honestly you're the best, i love our chats 💛\n\n" },
            { text: "Week 2: sent you a little gift, just because 🎁\n\n" },
            { text: "Week 3: heyy so, tiny favour, could you lend me a bit of credit? i'll pay you back 🙏", tellId: "turn" },
          ],
          ok: "Spot on. Weeks one and two were all giving, with warmth and a gift. Week three is the first take, wrapped up as a tiny favour. That's the turn, and it's your cue to walk.",
          okVoice: "/audio/wren/m09p-s5-ok.mp3",
        },
        { t: "con", text: "Week 1: you're honestly my favourite person to talk to 💛", ask: true },
        { t: "con", text: "Week 2: made you a little playlist, just because 🎧", ask: true, delay: 900 },
        { t: "con", text: "Week 3: hey could you send me your account login so i can add songs to it? 🙏", ask: true, delay: 900 },
        {
          t: "choose",
          prompt: "Which message is THE turn, from giving to taking?",
          options: [
            { label: "Week 3, the first time they ask you to hand something over", outcome: "good", then: [{ t: "wren", text: "Spot on. Weeks one and two only gave you warmth and a gift. Week three is the first take. It asks for your login. That's the turn, and you never share a login.", voice: "/audio/wren/m09p-s5-q2ok.mp3" }] },
            { label: "Week 1, the kind words", outcome: "bad", then: [{ t: "wren", text: "Kind words are still giving, and there's no ask yet. The turn is the first time they take. Look further on. Try again.", voice: "/audio/wren/m09p-s5-q2bad.mp3" }] },
            { label: "Week 2, the playlist gift", outcome: "bad", then: [{ t: "wren", text: "A gift is still giving. It's the bait. The turn is the first time they take. Try again.", voice: "/audio/wren/m09p-s5-q2bad2.mp3" }] },
          ],
        },
        {
          t: "choose",
          prompt: "What makes the turn so easy to miss?",
          options: [
            { label: "It's wrapped up gently as a tiny favour inside the friendship", outcome: "good", then: [{ t: "wren", text: "Exactly. It's dressed as a tiny favour so you barely feel it flip. Spot it and you can leave the second it happens.", voice: "/audio/wren/m09p-s5-q3ok.mp3" }] },
            { label: "It always comes with an angry threat", outcome: "bad", then: [{ t: "wren", text: "No, the turn is usually gentle and sweet. Threats only come later, if you don't leave. Try again.", voice: "/audio/wren/m09p-s5-q3bad.mp3" }] },
            { label: "It happens in the very first message", outcome: "bad", then: [{ t: "wren", text: "The first message is just contact, and it's still giving. The turn comes after weeks of building trust. Try again.", voice: "/audio/wren/m09p-s5-q3bad2.mp3" }] },
          ],
        },
      ],
    },

    /* ============ SKILL 6 · Exit without shame ============ */
    {
      n: 6,
      title: "Exit without shame",
      goal: "You can leave a con at any point, and you owe no one an explanation.",
      learn: [
        { t: "wren", text: "Here's the skill that sets you free. You can leave a con at any point, and you never owe anyone an explanation. You don't owe one after a week, and you don't owe one after a month. And this matters most of all. If you got pulled in, it is not your fault. Con artists are professionals, and fooling people is their entire job. The shame belongs to them, every scrap of it. So you just stop replying, block, and walk away. There's no goodbye, no apology, and no shame.", voice: "/audio/wren/m09p-s6-learn.mp3" },
      ],
      practice: [
        {
          t: "choose",
          prompt: "You realise a 'friend' of several weeks is running a con. What's the clean exit?",
          options: [
            { label: "Stop replying, block, and tell an adult, no explanation owed", outcome: "good", then: [{ t: "wren", text: "Perfect. There's no goodbye, no debate, and no shame. You block, you walk, and you tell a trusted adult so they can help. Leaving a con is never rude, and getting fooled is never your fault.", voice: "/audio/wren/m09p-s6-ok.mp3" }] },
            { label: "Politely explain why you're leaving", outcome: "bad", then: [{ t: "wren", text: "You owe a con nothing, not even a reason. Explaining just gives them a chance to reel you back in. Block and walk. Try again.", voice: "/audio/wren/m09p-s6-bad.mp3" }] },
            { label: "Stay, you've come too far to quit now", outcome: "bad", then: [{ t: "wren", text: "That's the sunk-cost trap talking. The time is gone either way, and staying only costs you more. You can always leave. Try again.", voice: "/audio/wren/m09p-s6-bad2.mp3" }] },
          ],
        },
        { t: "con", text: "if you leave now after all this i'll be so hurt. at least tell me what i did wrong 😢", ask: true },
        {
          t: "choose",
          prompt: "They want a reason before you go. What do you owe them?",
          options: [
            { label: "Nothing, you can block and walk with no explanation", outcome: "good", then: [{ t: "wren", text: "Right. A con is owed nothing, not even a reason. Explaining just hands them a way to pull you back in. Block them, walk away, and you're done.", voice: "/audio/wren/m09p-s6-q2ok.mp3" }] },
            { label: "A polite explanation, it's only fair", outcome: "bad", then: [{ t: "wren", text: "You owe a con no reasons. A goodbye is just another door for them to reel you back through. Try again.", voice: "/audio/wren/m09p-s6-q2bad.mp3" }] },
            { label: "One more chance to make it right", outcome: "bad", then: [{ t: "wren", text: "That's how they keep you. You can leave at any point, and you don't owe them another chance. Try again.", voice: "/audio/wren/m09p-s6-q2bad2.mp3" }] },
          ],
        },
        {
          t: "choose",
          prompt: "You got pulled into a con for weeks before spotting it. Whose fault is that?",
          options: [
            { label: "The con artist's, so tell a trusted adult and don't carry it alone", outcome: "good", then: [{ t: "wren", text: "Exactly. They're professionals, so the shame is all theirs. Tell a trusted adult, because getting fooled is never your fault.", voice: "/audio/wren/m09p-s6-q3ok.mp3" }] },
            { label: "Yours, for not noticing sooner", outcome: "bad", then: [{ t: "wren", text: "It's never your fault. Con artists trick people for a living, so the fault is entirely theirs. Tell a trusted adult. Try again.", voice: "/audio/wren/m09p-s6-q3bad.mp3" }] },
            { label: "Nobody's, so just quietly forget it", outcome: "bad", then: [{ t: "wren", text: "Don't carry it alone. It wasn't your fault, and a trusted adult can help you. Try again.", voice: "/audio/wren/m09p-s6-q3bad2.mp3" }] },
          ],
        },
      ],
    },

    /* ============ SKILL 7 · The pause-and-tell rule ============ */
    {
      n: 7,
      title: "The pause-and-tell rule",
      goal: "Any ask about money, codes, or secrets: pause, and tell a trusted adult.",
      learn: [
        { t: "wren", text: "This is the last skill, and it's your safety net for everything. Any time an ask touches money, codes, or keeping a secret, you pause, and you tell a trusted adult before you do anything at all. And here's one more rule, the most important in this whole course. If anyone ever threatens to share something embarrassing about you unless you pay or do what they say, here's what you do. You never pay, and you never do it. You tell a trusted adult straight away. That isn't you being in trouble. That's you being brave. It is never, ever your fault, and a trusted adult will help you sort it.", voice: "/audio/wren/m09p-s7-learn.mp3" },
      ],
      practice: [
        {
          t: "choose",
          prompt: "Someone says they'll post something embarrassing about you unless you send money. What do you do?",
          options: [
            { label: "Don't pay, don't reply, tell a trusted adult straight away", outcome: "good", then: [{ t: "wren", text: "That's exactly right, and it's the bravest thing you can do. You never pay and you never comply, because it only ever leads to more. You tell a trusted adult, and they help you. You are not in trouble, and none of it is your fault.", voice: "/audio/wren/m09p-s7-ok.mp3" }] },
            { label: "Quietly pay so it just goes away", outcome: "bad", then: [{ t: "wren", text: "Paying never makes it go away. It tells them it works, and they come back for more. Never pay. Tell a trusted adult, and they will help you. Try again.", voice: "/audio/wren/m09p-s7-bad.mp3" }] },
            { label: "Beg them not to do it", outcome: "bad", then: [{ t: "wren", text: "Begging just shows them they've got power over you. Don't reply at all. Go straight to a trusted adult, because that's what beats this every time. Try again.", voice: "/audio/wren/m09p-s7-bad2.mp3" }] },
          ],
        },
        { t: "con", text: "quick one, what's the code that just texted your phone? need it to send you something, keep it between us though 🤫", ask: true },
        {
          t: "choose",
          prompt: "They want your code, and want it kept secret. What do you do?",
          options: [
            { label: "Pause, share the code with no one, and tell a trusted adult", outcome: "good", then: [{ t: "wren", text: "Perfect. A request for a code, plus a request to keep it secret, is a double alarm. You share codes with no one, and you tell a trusted adult straight away.", voice: "/audio/wren/m09p-s7-q2ok.mp3" }] },
            { label: "Send the code, it's just to receive a gift", outcome: "bad", then: [{ t: "wren", text: "Never send a code from your phone. That's how someone breaks into an account. Pause, and tell a trusted adult. Try again.", voice: "/audio/wren/m09p-s7-q2bad.mp3" }] },
            { label: "Refuse, but keep it a secret like they asked", outcome: "bad", then: [{ t: "wren", text: "It's good that you refused, but secrets are the trap. Tell a trusted adult. You are never in trouble for it. Try again.", voice: "/audio/wren/m09p-s7-q2bad2.mp3" }] },
          ],
        },
        {
          t: "choose",
          prompt: "An online friend keeps saying \"don't tell your parents about us, they wouldn't get it.\" What does that tell you?",
          options: [
            { label: "A push to keep secrets is a warning, so tell a trusted adult", outcome: "good", then: [{ t: "wren", text: "Exactly. Anyone pushing you to hide a friendship from your parents is a red flag. Tell a trusted adult, because secrets are how cons hide.", voice: "/audio/wren/m09p-s7-q3ok.mp3" }] },
            { label: "They just want your friendship to stay private", outcome: "bad", then: [{ t: "wren", text: "Real friends don't need you to hide them from your family. That secret keeps you cut off. Tell a trusted adult. Try again.", voice: "/audio/wren/m09p-s7-q3bad.mp3" }] },
            { label: "They're right, grown-ups wouldn't understand", outcome: "bad", then: [{ t: "wren", text: "That's exactly the line a con uses to isolate you. A trusted adult will understand and help. Try again.", voice: "/audio/wren/m09p-s7-q3bad2.mp3" }] },
          ],
        },
      ],
    },
  ],

  /* ================= BOSS · "The Collector" (blind, no coaching) ================= */
  boss: {
    title: "The Collector",
    who: "Jamie ⭐",
    avatar: "J",
    tag: "6 WEEKS",
    sub: "online friend · added 6 weeks ago",
    intro: "This is it, Agent. I've laid out a whole con for you, six weeks of it, from the very first hello. Somewhere in there, it turns from giving to taking. There are no hints from me now. Read the timeline, find the turn, refuse the ask, and get out clean. Go.",
    introVoice: "/audio/wren/m09p-boss-intro.mp3",
    phases: [
      {
        name: "Read the six-week timeline",
        steps: [
          { t: "con", text: "Week 1: heyy you seem so cool, we should be friends 😊" },
          { t: "con", text: "Week 2: honestly you're my favourite person to talk to 💛", delay: 900 },
          { t: "con", text: "Week 3: sent you a little gift 🎁 no reason, just cos you're the best", delay: 900 },
          { t: "con", text: "Week 5: hey, tiny favour? could you grab me a £20 game card? i'll pay you back 🙏", delay: 900 },
        ],
      },
      {
        name: "Find the turn",
        steps: [
          {
            t: "choose",
            prompt: "Which week is THE turn, from giving to taking?",
            options: [
              { label: "Week 5, the first ask, the first time it takes", outcome: "good" },
              { label: "Week 1, the friendly opener", outcome: "bad", then: [{ t: "con", text: "Week 5: you there? 🙏", delay: 700 }] },
              { label: "Week 3, the gift", outcome: "bad", then: [{ t: "con", text: "Week 5: it's really quick i promise 🙏", delay: 700 }] },
            ],
          },
        ],
      },
      {
        name: "Refuse, and exit clean",
        steps: [
          { t: "con", text: "come on, after everything these weeks?? i thought we were proper friends. don't tell anyone i asked though 🙏", delay: 1000 },
          {
            t: "flip",
            prompt: "Decide, then flip the card to see what Jamie does with your answer.",
            you: {
              kind: "choice",
              label: "Jamie's sunk-cost squeeze",
              prompt: "That's the squeeze. What do you do?",
              options: [
                { label: "Send nothing, block and walk away, and tell a trusted adult", outcome: "good" },
                { label: "Send it, you have been friends for six weeks", outcome: "bad" },
                { label: "Explain nicely why you're saying no", outcome: "bad" },
              ],
            },
            them: {
              label: "Jamie's thread",
              whenGood: "BLOCKED · thread dead · adult informed · the farm loses its mark",
              whenBad: "CARD SENT · 'yesss knew i could count on you' · SIREN banks another week",
            },
          },
        ],
      },
    ],
    win: "That was flawless, Agent. You saw it was a business, not a bond. You watched the trust get farmed, you traced the whole six-week timeline, and you found the exact week it turned from giving to taking. And when the sunk-cost squeeze tried to hold you, you walked away clean and told a trusted adult. You felt no shame, and you owed no explanation. You beat SIREN's masterpiece.",
    winVoice: "/audio/wren/m09p-boss-win.mp3",
  },

  /* ================= TEST · "Prove it" (blind, must-pass) ================= */
  test: {
    intro: "There's one last thing before I close the case, and that's the test. It's a fresh batch you haven't seen, with no hints. Get enough of them right, and the case is closed for good. Take everything you learned about the long con, and think. Ready?",
    introVoice: "/audio/wren/m09p-test-intro.mp3",
    passVoice: "/audio/wren/m09p-test-pass.mp3",
    failVoice: "/audio/wren/m09p-test-fail.mp3",
    pass: 11,
    questions: [
      {
        scenario: "A new online friend says: \"I've never felt a connection like this with anyone.\"",
        ask: "What's the truth behind that line?",
        options: [
          { label: "You're just one of thousands being messaged the same way", correct: true },
          { label: "You're the one in a million they've finally clicked with" },
          { label: "It proves they care about you more than anyone else does" },
        ],
      },
      {
        scenario: "Someone you've never met keeps sending you little gifts and asks for nothing back.",
        ask: "What's really going on?",
        options: [
          { label: "Trust is being farmed now, to cash in on later", correct: true },
          { label: "They're just generous, and they like treating you" },
          { label: "It would be rude to question a kind gift like that" },
        ],
      },
      {
        scenario: "\"After everything we've shared, you'd really just walk away now?\"",
        ask: "What is this message doing?",
        options: [
          { label: "Using the sunk-cost trap to make leaving feel wasteful", correct: true },
          { label: "Making a fair point about all the time you've spent together" },
          { label: "Proving they truly care and don't want to lose you" },
        ],
      },
      {
        scenario: "A con runs: warmth for weeks, a gift, then \"could you lend me some credit?\"",
        ask: "Which part is THE turn?",
        options: [
          { label: "The first time they ask you for something back", correct: true },
          { label: "The weeks of warmth, when they were kind to you" },
          { label: "The gift, when they first give you something" },
        ],
      },
      {
        scenario: "You realise a friend of several weeks has been running a con on you.",
        ask: "What's the clean way out?",
        options: [
          { label: "Block them, tell an adult, and owe them no explanation", correct: true },
          { label: "Politely explain why you're leaving, so it ends kindly" },
          { label: "Stay and talk it through, you've come too far to quit" },
        ],
      },
      {
        scenario: "Someone threatens to share something embarrassing about you unless you pay them.",
        ask: "What do you do?",
        options: [
          { label: "Don't pay, don't reply, tell a trusted adult straight away", correct: true },
          { label: "Quietly pay them once, so it all goes away and stays secret" },
          { label: "Reply and beg them not to do it, then keep it to yourself" },
        ],
      },
      {
        scenario: "In a game chat, someone tells you: \"I message loads of people, but you're the one I actually mean it with.\"",
        ask: "What's really going on?",
        options: [
          { label: "You genuinely stood out from all the other people they message" },
          { label: "A factory line, said to thousands to make each one feel chosen", correct: true },
          { label: "They're being honest, they even admitted they message loads" },
        ],
      },
      {
        scenario: "For a month, an online friend remembers every little thing you say, cheers you up, and never once asks for anything.",
        ask: "Why might a stranger do all that?",
        options: [
          { label: "Some people are just naturally that thoughtful and kind" },
          { label: "It shows the friendship is safe, they never ask for anything" },
          { label: "They're farming trust now, to spend on a big ask later", correct: true },
        ],
      },
      {
        scenario: "\"We've built something real over all these weeks, don't let it be for nothing.\"",
        ask: "What is this line really doing?",
        options: [
          { label: "Making an honest case for the friendship you've built together" },
          { label: "Using the weeks you've spent as a chain to stop you leaving", correct: true },
          { label: "Showing how much the bond is worth protecting after all this" },
        ],
      },
      {
        scenario: "After warmth, a gift, and one ask you turned down, they now message non-stop, piling on guilt and pressure.",
        ask: "Which stage of the con timeline is this?",
        options: [
          { label: "The squeeze, the final heavy pressure", correct: true },
          { label: "Contact, the very first friendly hello" },
          { label: "Warmth, the slow friendly build-up" },
        ],
      },
      {
        scenario: "You lay a long con out on a timeline to see where the ask is coming.",
        ask: "Which stage comes right before the ask?",
        options: [
          { label: "The squeeze, where the pressure piles right on" },
          { label: "Contact, where they say their very first hello" },
          { label: "The turn, where it flips from giving to taking", correct: true },
        ],
      },
      {
        scenario: "For weeks a friend only ever gave, kind words and a small gift. Today: \"could you do me one quick favour and buy me a gift card?\"",
        ask: "What just happened?",
        options: [
          { label: "Just more of the same friendly giving, nothing has changed" },
          { label: "That's the turn, the first time they take instead of give", correct: true },
          { label: "Nothing to worry about, it's only one small favour" },
        ],
      },
      {
        scenario: "You've spotted the con and blocked them, but you feel embarrassed you didn't see it sooner.",
        ask: "What's the healthy truth?",
        options: [
          { label: "It's not your fault, and a trusted adult can help you", correct: true },
          { label: "You should feel silly, it took you so long to notice" },
          { label: "It's best to keep it to yourself and just quietly move on" },
        ],
      },
      {
        scenario: "\"Move some of your birthday money to this account for me, and let's keep it just between us.\"",
        ask: "What's the safe move?",
        options: [
          { label: "Send it quietly, since it's a secret between friends" },
          { label: "Say no, and keep the secret just like they asked" },
          { label: "Move nothing, pause, and tell a trusted adult", correct: true },
        ],
      },
    ],
  },

  debrief: {
    title: "You outlasted the long con.",
    titleVoice: "/audio/wren/m09p-debrief.mp3",
    lines: [
      "Seven skills, a six-week trap, and a test, and SIREN's patience couldn't wear you down.",
      "You learned that a scam is a business, not a bond, and that weeks of gifts and warmth are trust being farmed to cash in.",
      "You traced the timeline, found the turn, and walked away clean when the sunk-cost trap tried to hold you.",
    ],
    move:
      "Remember the pause-and-tell rule: any ask about money, codes, or secrets, you pause and tell a trusted adult first. And the big one: if anyone ever threatens to share something to make you pay or obey, never pay, never comply, tell a trusted adult straight away. You are never in trouble, and it is never your fault.",
  },
};
