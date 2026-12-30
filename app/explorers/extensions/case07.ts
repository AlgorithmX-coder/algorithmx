/* Case 007 Extension: Borrowed Hands (Cyber Explorers, ages 10-13).
 *
 * Optional, about 16 minutes, offered once Case 007 (Account Takeover) is
 * closed. MIMIC is wearing a new face: Ava's real PixelPlay account, and it
 * has been messaging her best friend, Kemi. Entirely new evidence, a step
 * harder than the case, and ONLY the skills of this case and the ones
 * before it:
 *   - real account, wrong hands: the account proves only the account, and
 *     style (slang, jokes, homework chat) can be copied;
 *   - the signs: the panic open and the explain-away excuse (cover stories),
 *     and the weird-ask alarm (codes, money, secrecy) from any account;
 *   - out-of-band: settle it on a channel the copycat doesn't hold (a call,
 *     school, the real person off both apps), never by asking in the chat;
 *   - a login code you never asked for means someone is trying to get into
 *     your account, so it stays yours;
 *   - the rescue: never tip off the thief, the owner reports it with an
 *     adult on the real app, warn people in plain words with no link or
 *     screenshot, and agree a check question asked off the app.
 * Everything is pretend. PixelPlay is the course's own; every account and
 * address here is made up.
 *
 * FACT TABLE (every stage, hint and debrief line is written from this):
 *   Kemi and Ava, best friends since Year 3. Ava's real PixelPlay account:
 *   her photo, her history, her jokes (pixelplay.com/u/avak).
 *   Stage 1, nine messages from it. Weird asks 3: the code, keep it secret
 *   even from your mum, money for a game top-up. Cover stories 3: the
 *   emergency open, new phone so messages might look weird, can't call from
 *   her nan's because of the signal. Style 3: heyyy it's me, the rematch she
 *   is owed, the science homework.
 *   Stage 2, four moments. Send the code, it runs out in two minutes (call
 *   Ava on her real number). Can't call, at her nan's (send nothing, ask her
 *   at school tomorrow). A new chat, Ava (backup), says the main one was
 *   hacked and asks for the code (check with Ava off both apps). A login
 *   code Kemi never asked for lands on her phone and the account says it is
 *   Ava's, sent by mistake (send nothing: it is for Kemi's own account).
 *   Stage 3, Kemi caught Ava at lunch: Ava sent none of it. The account has
 *   posted a free gems sign-in link to the class group
 *   (pixelplay-gems-event.net/claim). Kemi sends the account nothing; Ava
 *   and her mum report it in the real app; Kemi warns the class in plain
 *   words; Kemi's own code stayed hers and she changes her password; they
 *   agree a check question, asked off the app.
 *
 * WREN says the briefing, each stage's instruction and the closing line,
 * word for word as written here (scripts/wren-voice-scripts/mission07ext.mjs),
 * and every piece of answer feedback and each debrief question (voice.ts
 * builds those lines from this file; content.test.ts checks them against the
 * script). Spoken text follows scripts/lint-wren-voice-scripts.mjs: no quote
 * marks, no handles or symbols, no capitals for stress, short sentences. */

import type { ExplorersExtension } from "./types";

const WHO = {
  title: "Who's who",
  lines: [
    "Kemi and Ava have been best friends since Year 3.",
    "This is Ava's real PixelPlay account: her photo, her history, her jokes.",
    "Today it sent Kemi nine messages. Each one is below, one at a time.",
  ],
};

export const CASE07_EXTENSION: ExplorersExtension = {
  caseNo: 7,
  caseId: "explorers-m07",
  title: "Borrowed Hands",
  minutes: 16,
  solidify: "Nine messages from a borrowed face, four moments to settle and a rescue to run. The same skills as the case, a step harder.",
  skills: [
    "Real account, wrong hands: read the asks, the cover stories and the style",
    "Switch the channel: check where the copycat can't reach",
    "The rescue: no tip-off, a real report and a warning with no bait",
  ],

  briefing: {
    text: "Welcome back, Agent. You closed Account Takeover, but MIMIC is wearing a new face. This time it belongs to Ava, and it's been messaging her best friend, Kemi. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",
    voice: "/audio/wren/m07-ext-briefing.mp3",
    plan: [
      "Read the costume: sort nine messages from Ava's real account into weird asks, cover stories and style.",
      "Switch the channel: pick the right move at four moments, then say why.",
      "Run the rescue: help Kemi put things right once the hijack is confirmed.",
    ],
  },

  stages: [
    /* --------------------------------------------- stage 1: read the costume */
    {
      kind: "sort",
      id: "costume",
      title: "Read the costume",
      minutes: 5,
      instruction:
        "This is Ava's real account, and today it's been messaging Kemi. Sort each message. Is it a weird ask, a cover story, or just Ava's style?",
      voice: "/audio/wren/m07-ext-s1.mp3",
      context: WHO,
      noun: "messages",
      bins: [
        { id: "ask", label: "A weird ask", hint: "a code, money or secrecy" },
        { id: "cover", label: "A cover story", hint: "a panic or an excuse" },
        { id: "style", label: "Just her style", hint: "anyone could copy it" },
      ],
      items: [
        {
          id: "panic",
          meta: "PIXELPLAY CHAT · Ava",
          text: "kemi!! are you there?? it's an emergency, answer quick",
          bin: "cover",
          why: "A panic open. The rush is the costume talking, so Kemi doesn't stop to check.",
          hint: "Look again. Does it ask for anything yet, or is it setting the mood?",
        },
        {
          id: "code",
          meta: "PIXELPLAY CHAT · Ava",
          text: "a code's about to land on your phone. just send it straight to me",
          bin: "ask",
          why: "A code ask. A code is a key to an account, and real friends never ask for your key.",
          hint: "Look again. What is she asking Kemi to hand over?",
        },
        {
          id: "hi",
          meta: "PIXELPLAY CHAT · Ava",
          text: "heyyy it's me lol",
          bin: "style",
          why: "Pure Ava, slang and all. A copycat copies her voice first, so it proves nothing either way.",
          hint: "Look again. Does it ask for anything, or push any feeling?",
        },
        {
          id: "phone",
          meta: "PIXELPLAY CHAT · Ava",
          text: "new phone, so my messages might look a bit weird today",
          bin: "cover",
          why: "An excuse, handed over before Kemi asked anything. It explains away whatever looks odd, so she won't check.",
          hint: "Look again. Why would she explain herself before Kemi has asked anything?",
        },
        {
          id: "secret",
          meta: "PIXELPLAY CHAT · Ava",
          text: "don't tell anyone about this, not even your mum",
          bin: "ask",
          why: "Secrecy. It quietly unplugs everyone who would catch the trick.",
          hint: "Look again. Who does this keep out of the loop?",
        },
        {
          id: "rematch",
          meta: "PIXELPLAY CHAT · Ava",
          text: "you still owe me that rematch btw",
          bin: "style",
          why: "Banter, with no ask and no pressure. Anyone who read their old chats could copy it.",
          hint: "Look again. Is there an ask in it, or just a joke between friends?",
        },
        {
          id: "money",
          meta: "PIXELPLAY CHAT · Ava",
          text: "can you lend me some money for a game top-up? I'll explain later",
          bin: "ask",
          why: "A money ask, with the story saved for later. Money from any account sets off the alarm.",
          hint: "Look again. What does she want Kemi to send?",
        },
        {
          id: "nan",
          meta: "PIXELPLAY CHAT · Ava",
          text: "can't call, I'm at my nan's and the signal's awful",
          bin: "cover",
          why: "An excuse that blocks a call. It's there to stop Kemi checking on another channel.",
          hint: "Look again. What would Kemi normally do to check, and what does this stop?",
        },
        {
          id: "homework",
          meta: "PIXELPLAY CHAT · Ava",
          text: "did you finish the science homework?",
          bin: "style",
          why: "Friends ask about homework all the time. It's ordinary, so it proves nothing.",
          hint: "Look again. Is this a weird ask, or something friends ask every day?",
        },
      ],
      solved:
        "Nine messages, three piles. Three weird asks: a code, money and secrecy. Three cover stories: a panic and two excuses. And three that were just her style, which anyone can copy. Reading alone can't tell you whose hands are typing.",
    },

    /* --------------------------------------------- stage 2: switch the channel */
    {
      kind: "verdict",
      id: "channel",
      title: "Switch the channel",
      minutes: 5,
      instruction:
        "Now Kemi has to settle it. At each moment, pick the right move. Then pick the reason why.",
      voice: "/audio/wren/m07-ext-s2.mp3",
      noun: "moment",
      ask: "What's the right move?",
      right: "Right. Now, why?",
      items: [
        {
          id: "call",
          evidence: { meta: "PIXELPLAY CHAT · Ava", text: "send me that code the second it lands. it runs out in two minutes" },
          choices: [
            { text: "Ask in the chat: is it really you?" },
            { text: "Call Ava on her real number", correct: true },
            { text: "Check her photo and history match" },
          ],
          hint: "Not quite. Think about who is holding this chat right now.",
          reasons: [
            { text: "Her photo and history are the best proof", why: "They're real, because the account is real. They can't tell you whose hands are on it." },
            { text: "Calling is much quicker than typing", why: "Speed isn't the point. Where you check is." },
            { text: "A call is a channel MIMIC doesn't hold", correct: true, why: "Right. MIMIC only grabbed one channel, the chat. Step out of it, and the costume can't follow." },
            { text: "Ava always answers her calls straight away", why: "She might not pick up at once. What matters is that a call reaches the real Ava, not the account." },
          ],
        },
        {
          id: "school",
          evidence: { meta: "PIXELPLAY CHAT · Ava", text: "can't call, I'm at my nan's and the signal's awful. just trust me ok?" },
          choices: [
            { text: "Send nothing, and ask her at school tomorrow", correct: true },
            { text: "Send it, since she can't take a call right now" },
            { text: "Ask a question only Ava knows, in the chat" },
          ],
          hint: "Not quite. The excuse blocked one way of checking. Is there a way the chat can't reach?",
          reasons: [
            { text: "Any channel the copycat doesn't hold will do", correct: true, why: "Right. The excuse blocked a call, so use school instead. MIMIC has the chat, not the corridor." },
            { text: "A secret question in the chat would prove it", why: "MIMIC has years of their chat history to look the answer up in. Ask it somewhere else." },
            { text: "An excuse means she must be telling the truth", why: "An excuse handed over before you ask is a cover story. It's there to stop the check." },
            { text: "School is the only place anyone can check", why: "A call, a knock on the door or a parent would work too. Any channel MIMIC doesn't hold." },
          ],
        },
        {
          id: "backup",
          evidence: { meta: "NEW CHAT · Ava (backup)", text: "kemi it's me, my main account got hacked!! ignore it and send the code here instead" },
          choices: [
            { text: "Trust the backup, since it warned her" },
            { text: "Ask both chats something only Ava knows" },
            { text: "Check with Ava herself, off both apps", correct: true },
          ],
          hint: "Not quite. Two accounts, both wearing Ava's name. Can either chat settle it?",
          reasons: [
            { text: "A warning about a hack means it's the real one", why: "Anyone can send a warning. This one still ends with a code ask." },
            { text: "Neither chat can prove whose hands are typing", correct: true, why: "Right. Either account could be a costume. Only the real Ava, off both apps, can settle it." },
            { text: "Backup accounts are always the safe ones", why: "A new account is easy to make in anyone's name." },
            { text: "Two accounts mean that Ava has two phones", why: "Accounts aren't phones. Anyone can open one in Ava's name." },
          ],
        },
        {
          id: "mine",
          evidence: { meta: "KEMI'S PHONE, THEN PIXELPLAY CHAT", text: "A login code Kemi never asked for lands on her phone. Then Ava's account says: that code was meant for me, it came to you by mistake. pass it back?" },
          choices: [
            { text: "Send it back, it was a mix-up" },
            { text: "Ask for proof it's Ava first, then send it" },
            { text: "Send nothing. The code stays hers", correct: true },
          ],
          hint: "Not quite. Whose phone did the code land on, and why might that be?",
          reasons: [
            { text: "Codes from PixelPlay are always safe to share", why: "Real codes are the riskiest to share, because they really work." },
            { text: "It's only a mix-up, so it can't do any harm", why: "Codes don't go astray like that. It came to her phone because it belongs to her account." },
            { text: "Ava will be cross if Kemi doesn't send it", why: "Feelings are the lever here. The real Ava would never want Kemi's code." },
            { text: "That code belongs to Kemi's own account", correct: true, why: "Right. Someone is trying to get into Kemi's own account. The code is the key, so it stays hers." },
          ],
        },
      ],
      solved:
        "Four moments, four right moves. A call, the corridor at school, the real Ava off both apps, and a code that stayed with its owner. Faces lie. Channels don't.",
    },

    /* --------------------------------------------- stage 3: run the rescue */
    {
      kind: "response",
      id: "rescue",
      title: "Run the rescue",
      minutes: 6,
      instruction:
        "Last stage, Agent. Kemi caught Ava at lunch. Ava never sent any of it, so her account has been taken. Kemi has forwarded you what it just sent to the class group. Help her put it right, one step at a time.",
      voice: "/audio/wren/m07-ext-s3.mp3",
      friend: "Kemi",
      forwarded: {
        fromName: "Ava",
        address: "pixelplay.com/u/avak",
        body: "Everyone, PixelPlay is giving away free gems today! Sign in here before it ends:",
        link: "pixelplay-gems-event.net/claim",
      },
      friendSays: "Ava says it wasn't her, and now it's in the class group. I want to screenshot it and post it everywhere, so people know. Good idea?",
      steps: [
        {
          id: "reply",
          prompt: "First, Kemi wants to message the stolen account. What should she send it?",
          options: [
            {
              text: "I know it's you. Give Ava's account back",
              outcome: "Now MIMIC knows he's been spotted. He races through Ava's friends before anyone can stop him.",
              why: "Never tip off a thief mid-theft. Say nothing to the account.",
            },
            {
              text: "Nothing at all. Never tip off the thief",
              correct: true,
              outcome: "The account hears nothing, so MIMIC thinks he's safe. That buys Ava time to get it back.",
              why: "Right. Every move to fix this happens off his channel, where he can't see it.",
            },
            {
              text: "A made-up code, to trick him",
              outcome: "He tries it, it fails, and now he knows someone is onto him.",
              why: "Playing games with him still tips him off. Send nothing.",
            },
            {
              text: "A screenshot of his own message",
              outcome: "He sees it, and knows he's been caught. He moves faster.",
              why: "Anything sent to the account tells him he's spotted. Send nothing.",
            },
          ],
          log: "Nothing sent to the stolen account.",
        },
        {
          id: "report",
          prompt: "Who should report the stolen account, and how?",
          options: [
            {
              text: "Kemi, by signing in as Ava to fix it",
              outcome: "Kemi doesn't have Ava's login, and she shouldn't. Only Ava can get her own account back.",
              why: "Never sign in as someone else. The account's owner reports it.",
            },
            {
              text: "Nobody. It will sort itself out",
              outcome: "MIMIC keeps wearing Ava for days, messaging everyone she knows.",
              why: "A stolen account doesn't come back on its own. Someone has to report it.",
            },
            {
              text: "Ava, with an adult, in the real app",
              correct: true,
              outcome: "Ava and her mum report the theft in the real PixelPlay app, and start getting the account back.",
              why: "Right. The real owner, with a trusted adult, on the real app. That's how a face gets returned.",
            },
            {
              text: "Kemi, by posting about it in every group",
              outcome: "Lots of people hear about it, but PixelPlay doesn't. Nothing gets fixed.",
              why: "Posting isn't reporting. The report goes to the app, from Ava.",
            },
          ],
          log: "Ava and her mum reported it in the real app.",
        },
        {
          id: "warn",
          prompt: "Kemi still wants to warn the class. How should she do it?",
          options: [
            {
              text: "Screenshot the message, link and all, and post it everywhere",
              outcome: "The screenshot carries MIMIC's link into every group in school. Two people tap it.",
              why: "Sharing the bait just spreads the bait. Warn people in plain words.",
            },
            {
              text: "A plain message: Ava was hacked, don't tap the link",
              correct: true,
              outcome: "Everyone gets the warning, and nobody gets the link. Two friends who nearly tapped it don't.",
              why: "Right. Plain words, no links and no screenshots. The warning carries no bait.",
            },
            {
              text: "Say nothing, in case people panic",
              outcome: "Classmates keep tapping the link, thinking it really is from Ava.",
              why: "Silence lets the bait keep working. A plain warning stops it.",
            },
            {
              text: "Forward the message to everyone, with a warning on top",
              outcome: "The warning goes out, and so does the link inside it.",
              why: "Forwarding it forwards the bait. Write a fresh, plain warning instead.",
            },
          ],
          log: "A plain warning went out: no links, no screenshots.",
        },
        {
          id: "code",
          prompt: "Earlier, a login code Kemi never asked for landed on her phone. What does that tell her?",
          options: [
            {
              text: "Someone was trying to get into her account",
              correct: true,
              outcome: "Kemi kept the code to herself, so they never got in. She changes her password to be safe.",
              why: "Right. A code you never asked for means someone is at your door. The code stays yours.",
            },
            {
              text: "PixelPlay sent her a free bonus code by mistake",
              outcome: "She'd treat a key like a prize, and might hand it over next time.",
              why: "Login codes aren't prizes. They're keys to an account.",
            },
            {
              text: "The app had a small glitch",
              outcome: "She'd ignore the warning sign, and leave her door unwatched.",
              why: "Codes don't arrive by accident. Someone asked for one in her name.",
            },
            {
              text: "Ava's account wanted to say hello",
              outcome: "There's no hello in a login code.",
              why: "A login code only opens a door. It isn't a message.",
            },
          ],
          log: "Kemi's own code stayed hers.",
        },
        {
          id: "check",
          prompt: "How can Kemi and Ava catch the next costume faster?",
          options: [
            {
              text: "Swap passwords, so each can check the other's account",
              outcome: "Now one stolen password opens two accounts.",
              why: "Never share a password, even with a best friend.",
            },
            {
              text: "Always trust each other's accounts, whatever they say",
              outcome: "That's exactly what MIMIC was counting on.",
              why: "Trust the friend, not the account. Accounts can be borrowed.",
            },
            {
              text: "Ask a check question in the chat, if things feel odd",
              outcome: "MIMIC reads their old chats and finds the answer.",
              why: "The question has to be asked off the app, where the copycat can't look it up.",
            },
            {
              text: "Agree a check question, and ask it off the app",
              correct: true,
              outcome: "They pick one only the two of them know. If either account acts strange, they switch channels and ask it.",
              why: "Right. A secret question, asked on a channel the copycat doesn't hold, beats any costume.",
            },
          ],
          log: "They agreed a check question, asked off the app.",
        },
      ],
      solved:
        "Ava's getting her face back. Kemi tipped nobody off, and Ava reported it with her mum. The warning carried no bait, Kemi's code stayed hers, and they have a check question now. Protocol beats a hunch.",
    },
  ],

  /* Shown in this order, never shuffled. The right one sits second, fourth,
   * first, third and first; content.test.ts keeps it varied. */
  reflection: [
    {
      q: "The nine messages came from Ava's real account, with her real photo. Why didn't that prove Ava sent them?",
      skill: "Real account, wrong hands",
      options: [
        { text: "Real photos are often copied from other people", reason: "Not this time. The photo really was Ava's, because the account really was." },
        { text: "An account proves the account, not the hands", correct: true, reason: "Right. Accounts get borrowed. The only question is who's holding it." },
        { text: "Ava never uses her real photo online", reason: "She does, and it was hers. That's exactly why it fooled people." },
        { text: "Photos can't be seen in chats, only the names", reason: "The photo was right there. It just couldn't tell you whose hands were typing." },
      ],
    },
    {
      q: "Why couldn't Kemi settle it by asking, in the chat, a question only Ava would know?",
      skill: "Switch the channel",
      options: [
        { text: "Ava might not remember the answer in time", reason: "She'd remember. The trouble is that MIMIC can look it up." },
        { text: "Questions asked in a chat often get deleted", reason: "They don't. The question just reaches MIMIC, who's holding the chat." },
        { text: "Asking is rude between best friends", reason: "It isn't rude at all. It just has to be asked somewhere else." },
        { text: "MIMIC holds the chat and its history", correct: true, reason: "Right. He has years of their messages to look the answer up in. Ask it on a channel he doesn't hold." },
      ],
    },
    {
      q: "Ava's account said she couldn't take a call because of the signal at her nan's. Why was that a warning sign?",
      skill: "Cover stories",
      options: [
        { text: "It blocked the one check that would catch it", correct: true, reason: "Right. A cover story that stops you checking is there for a reason. Switch to another channel." },
        { text: "Nobody's nan lives somewhere with a bad signal", reason: "Plenty do. The problem isn't the signal. It's what the excuse stops you doing." },
        { text: "Calls are the only way to check anything", reason: "School, a knock on the door, a parent: any channel MIMIC doesn't hold will do." },
        { text: "Real friends never visit their family", reason: "They do, all the time. The excuse matters because of what it blocks." },
      ],
    },
    {
      q: "Why did Kemi's warning to the class work better as plain words than as a screenshot?",
      skill: "Warn without the bait",
      options: [
        { text: "Screenshots take too long to make", reason: "Speed isn't the issue. What's inside the screenshot is." },
        { text: "Plain words are easier for everyone to read", reason: "Maybe, but the real reason is what a screenshot carries." },
        { text: "A screenshot carries the bait with it", correct: true, reason: "Right. A screenshot spreads MIMIC's link to everyone it warns. Plain words carry no bait." },
        { text: "Teachers don't allow screenshots in groups", reason: "Rules aren't the point. The link inside the screenshot is." },
      ],
    },
    {
      q: "The login code was meant for Kemi's own account. Why does a code you never asked for mean trouble?",
      skill: "Your code stays yours",
      options: [
        { text: "It means someone is trying to get into your account", correct: true, reason: "Right. Someone is at your door, asking for the key. Keep it, and the door stays shut." },
        { text: "It means the app has a fault you should report", reason: "Codes don't arrive because of a fault. Someone asked for one in your name." },
        { text: "It means a friend has sent you a present", reason: "A login code isn't a present. It's a key to your account." },
        { text: "It means your phone needs switching off and on again", reason: "Your phone is fine. The code came because someone tried to sign in as you." },
      ],
    },
  ],

  debrief: {
    proved: [
      "You sorted nine messages from a real account: three weird asks, three cover stories and three bits of style anyone could copy.",
      "You made the right move at four moments: a call, school, the real Ava off both apps, and a code that stayed Kemi's.",
      "You ran the rescue: no tip-off, a proper report, a warning with no bait, and a check question for next time.",
    ],
    text: "Right face, wrong hands, and you caught it every time, Agent. You read the costume, switched the channel and ran a clean rescue with Kemi. MIMIC is going to need a new face. Extension done.",
    voice: "/audio/wren/m07-ext-debrief.mp3",
  },
};
