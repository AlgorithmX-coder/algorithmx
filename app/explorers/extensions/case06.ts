/* Case 006 Extension: Sweet Talk (Cyber Explorers, ages 11-14).
 *
 * Optional, about 16 minutes, offered once Case 006 (Social Engineering) is
 * closed. SIREN works on Omar's GameHub squad, the Night Owls, sweetly and
 * patiently. Entirely new evidence, a step harder than the case, and ONLY the
 * skills of this case and the ones before it:
 *   - the six levers: hurry, scarcity, authority, liking, fear, payback, and
 *     the ask they all push towards (a login, a code);
 *   - stacked levers: more than one in a message, each one still pulling;
 *   - one move ahead: liking is built before it is used, a sad story sets up
 *     the favour, guilt (payback plus fear) closes, and cons never end
 *     politely;
 *   - name it, kill it: a named lever loses its power, so name the trick,
 *     never the person;
 *   - a code is a key to an account, never a favour; and (Case 005) tell an
 *     adult you trust.
 * Everything is pretend. GameHub is the course's own; the Night Owls, the
 * Winter Cup and every account here are made up.
 *
 * FACT TABLE (every stage, hint and debrief line is written from this):
 *   Omar, a GameHub player, squad the Night Owls. Squadmate: Bea.
 *   Stage 1, two of SIREN's messages. The squad notice from Captain_Vale:
 *   Winter Cup sign-ups open (plain news); official organiser, sign-ups go
 *   through her (authority); four squad places left (scarcity); closes in 15
 *   minutes (hurry); matches on Saturday afternoons (plain); send your
 *   captain's login (the ask). The DM to Omar from Juno_Plays, in the squad
 *   for a week: funniest person in the squad (liking); the spare skin, so you
 *   owe me (payback); the squad kicked out and everyone blames you (fear); gg
 *   on Saturday (plain); send me your login (the ask). Six levers, three each.
 *   Stage 2, the slow con, as PipDraws: day 1, praise for his clip and a
 *   team-up idea (days of friendly chat follow, no ask); day 4, her account
 *   is locked and her mum will be cross (the favour comes next); later that
 *   evening she asks for her login code to go to his phone and he says not
 *   right now (guilt comes next); day 5, I thought you were different, and
 *   Omar names it out loud: payback and fear (the pressure loses its grip).
 *   Stage 3, Pip turns to Bea: kinder than Omar (liking), five minutes
 *   (hurry), tell the squad you let us down (fear), and the code coming to
 *   her phone. Bea says it's only a code, not her password. She stops, names
 *   the three levers, laughs at the trick, keeps the code, and tells her dad,
 *   who helps her report and block the account.
 *
 * WREN says the briefing, each stage's instruction and the closing line,
 * word for word as written here (scripts/wren-voice-scripts/mission06ext.mjs),
 * and every piece of answer feedback and each debrief question (voice.ts
 * builds those lines from this file; content.test.ts checks them against the
 * script). Spoken text follows scripts/lint-wren-voice-scripts.mjs: no quote
 * marks, no handles or symbols, no capitals for stress, short sentences. */

import type { ExplorersExtension } from "./types";

export const CASE06_EXTENSION: ExplorersExtension = {
  caseNo: 6,
  caseId: "explorers-m06",
  title: "Sweet Talk",
  minutes: 16,
  solidify: "Six levers to find, a slow con to read one move ahead and a friend with three levers stacked on her. The same skills as the case, a step harder.",
  skills: [
    "The six levers: hurry, scarcity, authority, liking, fear and payback",
    "One move ahead: liking first, then the sad story, then guilt",
    "Name it, kill it: name the trick, never the person",
  ],

  briefing: {
    text: "Welcome back, Agent. You closed Social Engineering, but SIREN hasn't packed up. She's working on Omar's squad, the Night Owls, sweetly and patiently. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",
    voice: "/audio/wren/m06-ext-briefing.mp3",
    plan: [
      "Find the levers: tap every lever in two of SIREN's messages to Omar's squad.",
      "One move ahead: call each move of a slow con before it lands, then say why.",
      "Name it, kill it: help Bea with three levers stacked in one message.",
    ],
  },

  stages: [
    /* --------------------------------------------- stage 1: find the levers */
    {
      kind: "spot",
      id: "levers",
      title: "Find the levers",
      minutes: 5,
      instruction:
        "ARC captured two of SIREN's messages to Omar's squad. Tap every line that pulls a lever. Leave the ordinary lines alone, and the ask itself too. The ask is what the levers push you towards.",
      voice: "/audio/wren/m06-ext-s1.mp3",
      docs: [
        {
          id: "notice",
          app: "SQUAD NOTICE · GAMEHUB",
          from: "posted by Captain_Vale",
          ask: "Tap every lever in this notice.",
          tellLabel: "Lever",
          fineLabel: "Not a lever",
          lines: [
            { id: "news", text: "Winter Cup sign-ups are open for GameHub squads.", why: "Plain news. It pushes no feeling at all, so it isn't a lever." },
            { id: "organiser", text: "I'm the official Winter Cup organiser, so every sign-up goes through me.", tell: true, why: "Authority. It's a title anyone can type, there to make her ask feel normal." },
            { id: "places", text: "Only four squad places are left.", tell: true, why: "Scarcity. Only four left makes a squad grab before it thinks." },
            { id: "clock", text: "Sign-ups close in 15 minutes.", tell: true, why: "Hurry. Fifteen minutes is there to stop you thinking, not to help you." },
            { id: "saturday", text: "Matches are played on Saturday afternoons.", why: "Just a time for the matches. It pushes no feeling, so leave it." },
            { id: "login", text: "Send me your captain's login and I'll add your squad.", why: "That's the ask itself, not a lever. The levers are the lines pushing you to say yes to it." },
          ],
          done: "Three levers in one polite notice: authority, scarcity and hurry, all pushing towards one login. Now for the message Omar got next.",
        },
        {
          id: "dm",
          app: "DM · GAMEHUB",
          from: "Juno_Plays, in the squad for a week",
          ask: "Tap every lever in this message to Omar.",
          tellLabel: "Lever",
          fineLabel: "Not a lever",
          lines: [
            { id: "funniest", text: "omar you're honestly the funniest person in this squad", tell: true, why: "Liking. A big compliment from someone he met a week ago, so a yes feels friendly." },
            { id: "skin", text: "remember I gave you my spare skin last week? so you kind of owe me one", tell: true, why: "Payback. A small gift, then a reminder of it, so he feels he owes her." },
            { id: "gg", text: "gg on Saturday btw", why: "Just friendly chat about a match. It pushes no feeling, so leave it." },
            { id: "blame", text: "if we don't sign up, the squad gets kicked out and everyone will blame you", tell: true, why: "Fear. Something bad happens unless he goes along with it, and the blame lands on him." },
            { id: "send", text: "just send me your login and I'll sort it all out", why: "That's the ask again, not a lever. It's the same login the notice wanted." },
          ],
        },
      ],
      solved:
        "Six levers found, three in each message. Authority, scarcity and hurry in the notice, then liking, payback and fear in the DM. Every one pushed towards the same login.",
    },

    /* --------------------------------------------- stage 2: one move ahead */
    {
      kind: "verdict",
      id: "ahead",
      title: "One move ahead",
      minutes: 5,
      instruction:
        "SIREN tried again with Omar, slower this time, as a new friend called Pip. ARC replayed the whole chat. Before each move lands, call what comes next. Then pick the reason why.",
      voice: "/audio/wren/m06-ext-s2.mp3",
      noun: "move",
      ask: "What comes next?",
      right: "Right. Now, why?",
      items: [
        {
          id: "warm",
          evidence: { meta: "DAY 1 · DM · PipDraws", text: "hey! saw your clip from the Winter Cup. you're so good, we should team up some time" },
          choices: [
            { text: "She asks for his login straight away" },
            { text: "Days of friendly chat, and no ask", correct: true },
            { text: "She stops messaging him after one day" },
          ],
          hint: "Not quite. Look at what she's doing in this message. Is she asking for anything yet?",
          reasons: [
            { text: "Cons always start with the ask, to save time", why: "Not this kind. A stranger who asks straight away gets a no. The friendliness has to come first." },
            { text: "Liking has to be built before it can be pulled", correct: true, why: "Right. A friend's ask is hard to refuse, so she spends days becoming a friend first." },
            { text: "Strangers lose interest quickly online", why: "A con doesn't lose interest. It's patient, because the ask at the end is the whole point." },
            { text: "Being friendly costs her nothing, so she'll never ask", why: "Friendly isn't the same as harmless. The kindness is the set-up." },
          ],
        },
        {
          id: "story",
          evidence: { meta: "DAY 4 · DM · PipDraws", text: "ugh, my account's been locked and my mum's going to be so cross with me" },
          choices: [
            { text: "A small favour that only Omar can do", correct: true },
            { text: "She sorts it out and never mentions it" },
            { text: "She asks Omar's parents to help her" },
          ],
          hint: "Not quite. After four days of being lovely, why would she tell him about a problem?",
          reasons: [
            { text: "She's just sharing her bad day with a friend, nothing more", why: "That's what it's dressed up as. But a con shares a problem so it can hand you the fix." },
            { text: "Locked accounts always unlock on their own", why: "That has nothing to do with what she does next. Watch what the story is for." },
            { text: "A sad story sets up the ask, so a no feels cruel", correct: true, why: "Right. The problem comes first, so that when the favour arrives, saying no feels unkind." },
            { text: "She wants Omar to tell an adult for her", why: "A con never invites an adult in. Adults are exactly who would spot it." },
          ],
        },
        {
          id: "no",
          evidence: { meta: "DAY 4 · LATER THAT EVENING", text: "Pip asks for her login code to be sent to Omar's phone. Omar replies: not right now, sorry." },
          choices: [
            { text: "She apologises and stops" },
            { text: "Guilt, to push him into a yes", correct: true },
            { text: "She tells him to ask an adult first" },
          ],
          hint: "Not quite. Think about what she still wants, even after his no.",
          reasons: [
            { text: "Cons push harder when they hear no", correct: true, why: "Right. A con never ends politely. She'll say she was kind to him, and that he's a bad friend. That's payback and fear together." },
            { text: "She's really hurt, and needs a moment", why: "Hurt can be real, but this follows a code ask. Hurt that comes with a demand is a tool." },
            { text: "Saying sorry would be the polite thing to do", why: "Polite isn't the plan. The plan is the code, so she pushes harder." },
            { text: "Guilt only works on young players", why: "Guilt works on anyone kind. That's exactly why she uses it." },
          ],
        },
        {
          id: "named",
          evidence: { meta: "DAY 5 · DM · PipDraws, then Omar", text: "Pip: wow. I thought you were different. Omar reads it and says out loud: that's payback, and that's fear." },
          choices: [
            { text: "He feels the pressure more" },
            { text: "Pip says sorry and becomes a real friend" },
            { text: "The pressure loses its grip on him", correct: true },
          ],
          hint: "Not quite. Think about how a lever feels once it has a name.",
          reasons: [
            { text: "Saying it out loud scares the scammer off for good", why: "Pip can't hear him. It works because of what it does to Omar, not to her." },
            { text: "Naming it makes Pip feel guilty instead of Omar", why: "Pip's feelings don't change at all. Omar's do." },
            { text: "Levers only work on players who are tired", why: "Levers work on anyone, tired or not. Naming them is what stops them." },
            { text: "Named, a lever is just her tool, not his feeling", correct: true, why: "Right. Pressure only works while it feels like his own. Seen from outside, it's just a trick with a name." },
          ],
        },
      ],
      solved:
        "Four moves, four calls. Friendship first, then a sad story, then guilt when he said no. And the spell broke the moment he named it.",
    },

    /* --------------------------------------------- stage 3: name it, kill it */
    {
      kind: "response",
      id: "name",
      title: "Name it, kill it",
      minutes: 5,
      instruction:
        "Last stage, Agent. Pip got nowhere with Omar, so she's turned to his squadmate Bea. Bea has forwarded you the message, and her thumb is over send. Help her, one step at a time.",
      voice: "/audio/wren/m06-ext-s3.mp3",
      friend: "Bea",
      forwarded: {
        fromName: "PipDraws",
        address: "gamehub.com/u/pipdraws",
        body: "Bea, Omar won't help me and I'm about to lose my whole account. You're so much kinder than him. A code is coming to your phone. Send it to me in the next 5 minutes, or I'll tell the squad you let us all down.",
      },
      friendSays: "She's really upset, and I don't want the squad thinking I let them down. It's only a code, not my password. Should I just send it?",
      steps: [
        {
          id: "stop",
          prompt: "Bea's about to send the code. What's the first move?",
          options: [
            {
              text: "Send it fast, before the five minutes run out",
              outcome: "The code goes to Pip, and the key to an account goes with it. The five minutes were never real.",
              why: "Rushing is the hurry lever doing its job. Stop first.",
            },
            {
              text: "Stop, and send nothing to anyone yet",
              correct: true,
              outcome: "Bea puts her phone face down. The five minutes pass, and nothing bad happens.",
              why: "Right. The clock is there to stop her thinking. Stopping is how she gets her thinking back.",
            },
            {
              text: "Reply and ask Pip why she needs it",
              outcome: "Pip has a sad answer ready, and a brand new deadline.",
              why: "Talking to the con gives it more time to pull. Stop first.",
            },
            {
              text: "Ask Omar to send it instead",
              outcome: "Now Omar is in the firing line again.",
              why: "Passing the ask on just moves the danger. Stop, and send nothing.",
            },
          ],
          log: "Bea stopped. Nothing sent.",
        },
        {
          id: "levers",
          prompt: "Which levers is Pip pulling in that one message?",
          options: [
            {
              text: "Scarcity, authority and payback",
              outcome: "Bea looks for them, but they aren't there. Nothing is running out, there's no title, and no favour is owed.",
              why: "None of those are in it. Read it line by line, and name the feeling each part pushes.",
            },
            {
              text: "Only hurry, from the five minutes",
              outcome: "Bea spots the clock, but misses the rest, and she still feels awful about the squad.",
              why: "Hurry is there, but it isn't alone. Two more levers are stacked on top of it.",
            },
            {
              text: "Liking, hurry and fear, all at once",
              correct: true,
              outcome: "Bea reads it again. Kinder than him is liking. Five minutes is hurry. Telling the squad is fear.",
              why: "Right. Three levers, stacked in one message. Seen from outside, each one is just a tool.",
            },
            {
              text: "None. She's upset, not pulling levers",
              outcome: "Bea feels sorry for Pip, and picks her phone back up.",
              why: "Upset can be real, but this comes with a clock, a threat and a code ask. That's a con.",
            },
          ],
          log: "Three levers named: liking, hurry and fear.",
        },
        {
          id: "say",
          prompt: "Bea's still wobbling. What do you say to her?",
          options: [
            {
              text: "You nearly fell for that? That was so obvious",
              outcome: "Bea goes red, and starts defending Pip to defend herself.",
              why: "Shame glues people to scams. Name the trick, never the person.",
            },
            {
              text: "Nothing. It's too awkward to bring up",
              outcome: "Bea is left alone with the pressure, and the clock in her head.",
              why: "Saying nothing leaves the levers working in the dark.",
            },
            {
              text: "Grab her phone and delete the whole chat",
              outcome: "The chat's gone, but Bea hasn't seen the trick. The next con will catch her.",
              why: "Deleting it hides the levers without breaking them. Bea needs to see them for herself.",
            },
            {
              text: "Point at each lever and say its name aloud",
              correct: true,
              outcome: "You say it together. That's liking, that's hurry, that's fear. Bea laughs. Named, it looks silly.",
              why: "Right. Name the trick, never the person. Now Bea owns the trick for good.",
            },
          ],
          log: "The trick was named, never the person.",
        },
        {
          id: "code",
          prompt: "Bea says it's only a code. What is that code really?",
          options: [
            {
              text: "A key to an account, never a favour",
              correct: true,
              outcome: "Bea sees it now. Whoever holds the code can open the account. No real friend needs it.",
              why: "Right. A real friend never needs your password or your code.",
            },
            {
              text: "Just a number, so it's harmless",
              outcome: "If Bea believed that, the code would go, and the account with it.",
              why: "A login code is a key. Handing it over opens the door.",
            },
            {
              text: "A friendship test, to show she really cares",
              outcome: "Pip would pass her own test, with an account in her hands.",
              why: "Real friendship never needs a code to prove it.",
            },
            {
              text: "A game reward Pip will share with the squad",
              outcome: "There's no reward. There's only an account, and someone trying to get into it.",
              why: "Nothing in the message mentions a reward. It's a code, and codes open accounts.",
            },
          ],
          log: "The code stays hers: a key, never a favour.",
        },
        {
          id: "adult",
          prompt: "The chat is still sitting on Bea's phone. What now?",
          options: [
            {
              text: "Message Pip: I know you're a scammer",
              outcome: "Pip sends a hurt reply, and a fresh clock, and the pressure starts all over again.",
              why: "Arguing gives the con another chance to pull. Tell someone who can help.",
            },
            {
              text: "Tell a trusted adult, then report and block the account",
              correct: true,
              outcome: "Bea shows her dad. Together they report Pip's account and block it, and Bea warns Omar.",
              why: "Right. A second pair of eyes, and a report, stop Pip trying the next player.",
            },
            {
              text: "Keep it a secret, so nobody thinks she nearly fell for it",
              outcome: "Bea keeps quiet, and Pip moves on to the next squadmate.",
              why: "Secrecy is how cons survive. Nobody is in trouble for nearly falling for one.",
            },
            {
              text: "Leave the chat open in case Pip says sorry",
              outcome: "Pip messages again at midnight, with a new clock.",
              why: "Cons never end politely. They push harder.",
            },
          ],
          log: "Her dad helped her report and block the account.",
        },
      ],
      solved:
        "Bea's safe, and so is the account. She stopped, named all three levers, laughed at the trick, kept the code and told an adult. Named levers have no power left.",
    },
  ],

  /* Shown in this order, never shuffled. The right one sits third, first,
   * second, fourth and second; content.test.ts keeps it varied. */
  reflection: [
    {
      q: "The squad notice was polite from start to finish. Why was it still a con?",
      skill: "The six levers",
      options: [
        { text: "Notices from organisers are always fake", reason: "Real organisers post notices too. What gave this one away was the push towards a login." },
        { text: "Polite messages are never safe to read", reason: "Reading is fine. Polite or not, the giveaway is the pressure behind the ask." },
        { text: "Three levers were pushing towards one login", correct: true, reason: "Right. A lever doesn't have to be rude. Authority, scarcity and hurry did the pushing, all very politely." },
        { text: "It came from someone Omar had never played with", reason: "Strangers post real notices too. The levers and the login ask are what made it a con." },
      ],
    },
    {
      q: "Pip spent days being friendly before she asked for anything. Why wait?",
      skill: "One move ahead",
      options: [
        { text: "A friend's ask is much harder to refuse", correct: true, reason: "Right. Liking gets built before it gets used. The days of friendliness were the set-up." },
        { text: "She was busy, and forgot to ask sooner", reason: "A con doesn't forget. The wait was part of the plan." },
        { text: "Asking on day one is against the game's rules", reason: "Rules don't stop a con. Waiting works because a friend is harder to say no to." },
        { text: "She wanted to see if Omar was really good at the game", reason: "His skill was never the point. The friendship was being built to be used." },
      ],
    },
    {
      q: "There was a five-minute clock in Pip's message to Bea. Why did Bea need to name the other two levers as well?",
      skill: "Stacked levers",
      options: [
        { text: "Clocks are the only lever that really matters", reason: "Hurry was just one of three. Liking and fear were still pulling." },
        { text: "Any lever left unnamed keeps on pulling", correct: true, reason: "Right. The clock was only one push. Until fear had a name too, Bea still worried about the squad." },
        { text: "Naming makes the message vanish", reason: "The message stays where it is. Naming changes how Bea feels about it." },
        { text: "Pip would have stopped if Bea had named the clock", reason: "Naming doesn't change what Pip does. It changes how Bea feels." },
      ],
    },
    {
      q: "Why was teasing Bea about nearly falling for it the wrong way to help her?",
      skill: "Name the trick, never the person",
      options: [
        { text: "Teasing is fine between good friends", reason: "Even between friends, shame makes people defend the con." },
        { text: "She might stop talking to Pip", reason: "That would be good. The trouble is that shame makes her defend Pip instead." },
        { text: "Bea hadn't nearly fallen for it at all", reason: "She was about to send the code. The problem was the teasing, not the truth." },
        { text: "Shame makes people defend the con", correct: true, reason: "Right. Name the trick, never the person. Then she owns the trick instead of hiding from it." },
      ],
    },
    {
      q: "Bea said it was only a code, not her password. Why is a code still never a favour?",
      skill: "Codes are keys",
      options: [
        { text: "Codes are always safe to share with friends", reason: "Not even with friends. A real friend never needs your code." },
        { text: "A code is a key that opens an account", correct: true, reason: "Right. Whoever holds the code can walk in. No real friend needs your key." },
        { text: "Codes stop working after five minutes", reason: "Even a short-lived code opens the door while it works. That's all a con needs." },
        { text: "Only a password can open an account", reason: "A code opens it just as well. That's why Pip wanted one." },
      ],
    },
  ],

  debrief: {
    proved: [
      "You found all six levers across two of SIREN's messages, and left the ordinary lines and the asks alone.",
      "You called four moves of a slow con before they landed, and saw the spell break once the levers were named.",
      "You helped Bea stop, name three stacked levers, keep the code and tell an adult.",
    ],
    text: "That's the carnival packed away for good, Agent. You found all six levers, read a slow con one move ahead, and helped Bea name the trick out loud. SIREN's sweet talk has nothing left to pull. Extension done.",
    voice: "/audio/wren/m06-ext-debrief.mp3",
  },
};
