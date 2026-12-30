/* Case 017 Extension: Read Sideways (Cyber Explorers, ages 10-13).
 *
 * Optional, about 15 minutes, offered once Case 017 (Deepfake) is closed.
 * GHOSTWRITER's mill is turning again, and Grace's school is right in its
 * path. Entirely new evidence, a step harder than the case, and ONLY the
 * skills of this case and the ones before it:
 *   - anything can be made to order (screenshots typed, reviews bought,
 *     faces made to say things), so pixel clues are a dead end: ask who
 *     benefits if I believe this?;
 *   - lateral reading: leave the page, open a second tab, search the claim.
 *     Its own site and About page are home turf, shares measure spread, and
 *     a real big story is reported by more than one real source;
 *   - AI gives leads to check, never final answers: it sounds just as sure
 *     when it's wrong;
 *   - still the mill kindly: don't forward, correct in plain text with no
 *     image and no shame, tell a teacher, report the post with the app's own
 *     report button, and never answer a fake with a fake.
 * Everything is pretend. PixelPlay and GameHub are the course's own; Grace,
 * the singer, the footballer, the game and every site here are made up.
 *
 * FACT TABLE (every stage, hint and debrief line is written from this):
 *   Stage 1, doc 1, six things from today's feeds. Made to order 3: a
 *   screenshot of a famous singer's post saying she's quitting music
 *   tonight; a video of a famous footballer saying a free skin code is in
 *   the comments; a leaked picture of the next GameHub console from an
 *   account made yesterday. Nobody gains 3: the school website moving sports
 *   day to Friday, a weather forecast for rain on Saturday, the drama club
 *   moving rehearsal to Thursday. Doc 2, six reviews of one new phone game.
 *   Made to order 3: five stars from an account made today; twelve reviews
 *   in a row with the same words; five stars from an account that reviewed
 *   200 games this week. Sounds real 3: three stars, levels repeat after a
 *   week; four stars, brother loves it, adverts annoying; two stars, crashed
 *   twice on an old tablet.
 *   Stage 2, the claim: PixelPlay is deleting every account that's been
 *   quiet for a month, this Friday. First posted by an account made two days
 *   ago; its link goes to deletion-alert.net, a site with no other stories.
 *   Grace's second tab, nine finds. Proves nothing 4: the linked site says
 *   100% confirmed; its About page says most trusted gaming news; 3,000
 *   shares before lunch; a chatbot says definitely true. A lead 2: the same
 *   chatbot names two gaming news sites it says reported it; a comment says
 *   PixelPlay put it on their own news page. A real check 3: PixelPlay's own
 *   news page, nothing about deleting accounts; the two sites the chatbot
 *   named, one has no such story and the other doesn't exist; a search, no
 *   real news site reports it.
 *   Stage 3, a screenshot of the school's account forwarded through the
 *   Year 8 chat: school closed tomorrow, burst pipe. Grace wants to send it
 *   to her cousin's chat. Steps: hold it and check first; a chatbot says yes,
 *   the school announced it, so use it as a lead and check the school's own
 *   site; the school's own app says all lessons as normal tomorrow, so post
 *   a kind correction in plain text with no image; tell a teacher quietly
 *   and report the post with the app's report button.
 *
 * WREN says the briefing, each stage's instruction and the closing line,
 * word for word as written here (scripts/wren-voice-scripts/mission17ext.mjs),
 * and every piece of answer feedback and each debrief question (voice.ts
 * builds those lines from this file; content.test.ts checks them against the
 * script). Spoken text follows scripts/lint-wren-voice-scripts.mjs: no quote
 * marks, no handles or symbols, no capitals for stress, short sentences, and
 * no spoken line opens on a name. */

import type { ExplorersExtension } from "./types";

export const CASE17_EXTENSION: ExplorersExtension = {
  caseNo: 17,
  caseId: "explorers-m17",
  title: "Read Sideways",
  minutes: 15,
  solidify: "Two sets of evidence with no pixel clues at all, a viral claim to check in a second tab, and a fake about a school to stop without spreading it. The same skills as the case, a step harder.",
  skills: [
    "Anything can be made to order: ask who benefits if you believe it",
    "Read sideways: check the claim in a second tab, outside its own house",
    "AI gives leads, not answers, and a fake is stopped kindly, never spread",
  ],

  briefing: {
    text: "Welcome back, Agent. You closed Deepfake, but GHOSTWRITER's mill is turning again, and Grace's school is right in its path. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",
    voice: "/audio/wren/m17-ext-briefing.mp3",
    plan: [
      "Who benefits: two sets of evidence, no pixel clues. Tap everything made to order.",
      "The second tab: sort what Grace found. Proves nothing, a lead, or a real check?",
      "Still the mill: help Grace stop a fake about her school, one step at a time.",
    ],
  },

  stages: [
    /* --------------------------------------------- stage 1: who benefits */
    {
      kind: "spot",
      id: "benefits",
      title: "Who benefits",
      minutes: 5,
      instruction:
        "First, today's catch. Nothing here has a pixel clue, so squinting won't help. For each thing, ask one question. Who benefits if you believe it? Then tap everything made to order.",
      voice: "/audio/wren/m17-ext-s1.mp3",
      docs: [
        {
          id: "feeds",
          app: "TODAY'S FEEDS · YEAR 8",
          from: "six things, all looking real",
          ask: "Six things from today's feeds. Tap every one that was made to order.",
          tellLabel: "Made to order",
          fineLabel: "Nobody gains",
          lines: [
            { id: "singer", text: "A screenshot of a famous singer's post: I'm quitting music tonight", tell: true, why: "Who benefits? Whoever wants the shock and the shares. A screenshot is a claim, never proof." },
            { id: "sports", text: "The school website: sports day moves to Friday", why: "The school's own site, saying something dull. Nobody gains a thing if you believe it." },
            { id: "footballer", text: "A video of a famous footballer: there's a free skin code in the comments", tell: true, why: "Who benefits? Whoever put that code in the comments. A famous face can be made to say anything now." },
            { id: "weather", text: "The weather forecast: rain on Saturday", why: "A forecast sells nothing and shocks nobody. There's no customer for a fake here." },
            { id: "leak", text: "A leaked picture of the next GameHub console, from an account made yesterday", tell: true, why: "Who benefits? A day-old account that wants followers, fast. A leak is the oldest bait there is." },
            { id: "drama", text: "A message from the drama club: rehearsal moves to Thursday", why: "A small change from a club she knows. Nobody wins anything from a fake rehearsal." },
          ],
          done: "Three made to order: the screenshot, the video and the leak. Each one had a customer. Now a harder set. Reviews.",
        },
        {
          id: "reviews",
          app: "REVIEWS · A NEW PHONE GAME",
          from: "all posted this week",
          ask: "Six reviews of the same new game. Tap every review that was made to order.",
          tellLabel: "Made to order",
          fineLabel: "Sounds real",
          lines: [
            { id: "today", text: "Five stars, from an account made today: best game ever, download it now!", tell: true, why: "A day-old account with one job. The one who gains is whoever sells the game." },
            { id: "repeat", text: "Three stars: fun, but the levels start repeating after a week", why: "Mixed, specific and a bit grumpy. That's what a real player sounds like." },
            { id: "twelve", text: "Twelve reviews in a row, all with the same words: an amazing game for all ages", tell: true, why: "Twelve people don't write the same sentence. Reviews get bought by the bucket." },
            { id: "brother", text: "Four stars: my brother loves it, but the adverts are annoying", why: "A real moan about adverts. Nobody gains from writing that." },
            { id: "factory", text: "Five stars, from an account that has reviewed 200 games this week", tell: true, why: "Two hundred games in one week? That's a review factory, not a player." },
            { id: "crash", text: "Two stars: it crashed twice on my old tablet", why: "A small, boring problem, told plainly. That's a real player, not a customer." },
          ],
        },
      ],
      solved:
        "Three more made to order: the day-old account, the copied sentence and the review factory. Pixel clues fade. Who benefits never does.",
    },

    /* --------------------------------------------- stage 2: the second tab */
    {
      kind: "sort",
      id: "sideways",
      title: "The second tab",
      minutes: 5,
      instruction:
        "Now the claim that's going round. Grace opened a second tab to check it. Sort everything she found. Does it prove nothing, give her a lead to check, or is it a real check?",
      voice: "/audio/wren/m17-ext-s2.mp3",
      context: {
        title: "The claim",
        lines: [
          "PixelPlay is deleting every account that's been quiet for a month. This Friday!",
          "First posted by an account made two days ago.",
          "Its link goes to deletion-alert.net, a site with no other stories.",
        ],
      },
      noun: "finds",
      bins: [
        { id: "nothing", label: "Proves nothing", hint: "the claim talking about itself" },
        { id: "lead", label: "A lead to check", hint: "points somewhere, not checked yet" },
        { id: "real", label: "A real check", hint: "outside the claim, and real" },
      ],
      items: [
        {
          id: "site",
          meta: "THE LINKED SITE",
          text: "The story says the news is 100% confirmed",
          link: "deletion-alert.net/pixelplay",
          bin: "nothing",
          why: "That's the claim's own house, vouching for itself. A site can say anything about its own story.",
          hint: "Where did this come from? Outside the claim, or part of it?",
        },
        {
          id: "about",
          meta: "ITS ABOUT PAGE",
          text: "The most trusted gaming news on the internet",
          bin: "nothing",
          why: "About pages are the storyteller's home turf. Anyone can call themselves trusted.",
          hint: "Who wrote this page? The same people as the claim?",
        },
        {
          id: "shares",
          meta: "THE FIRST POST",
          text: "Shared 3,000 times before lunch",
          bin: "nothing",
          why: "Shares measure spread, not truth. Fakes travel fast because they're built to.",
          hint: "Does a big number check anything, or does it just count?",
        },
        {
          id: "sure",
          meta: "AN AI CHATBOT",
          text: "Yes, this is definitely true.",
          bin: "nothing",
          why: "Confidence is its style, not its homework. It sounds just as sure when it's wrong.",
          hint: "Did the chatbot point anywhere she could look? Or did it just sound sure?",
        },
        {
          id: "named",
          meta: "THE SAME CHATBOT, ASKED FOR SOURCES",
          text: "It names two gaming news sites that it says reported the story",
          bin: "lead",
          why: "Leads, not answers. They're worth checking, but only a second tab can say if they're real.",
          hint: "Has anyone looked at those two sites yet?",
        },
        {
          id: "comment",
          meta: "A COMMENT ON THE POST",
          text: "PixelPlay put this on their own news page, go and look",
          bin: "lead",
          why: "A pointer, not proof. It tells her where to look, so she looks.",
          hint: "Has anyone checked this yet, or does it only point somewhere?",
        },
        {
          id: "news",
          meta: "SECOND TAB · PIXELPLAY'S OWN NEWS PAGE",
          text: "Nothing at all about deleting accounts",
          link: "pixelplay.com/news",
          bin: "real",
          why: "The real source, checked by her. Silence where the news should be.",
          hint: "Where did she find this, and who runs that page?",
        },
        {
          id: "two",
          meta: "SECOND TAB · THE CHATBOT'S TWO SITES",
          text: "One has no such story. The other doesn't exist.",
          bin: "real",
          why: "Checked, and empty. The chatbot made one site up. That's why AI gives leads, never answers.",
          hint: "She opened these herself. What does that make this?",
        },
        {
          id: "search",
          meta: "SECOND TAB · A SEARCH FOR THE CLAIM",
          text: "No real news site anywhere is reporting it",
          bin: "real",
          why: "A real story this big would be everywhere. The claim lives only in its own echo.",
          hint: "Is this the claim talking, or the world outside it?",
        },
      ],
      solved:
        "Sorted. Four things that proved nothing, two leads, and three real checks. Every real check said the same thing. Nobody real is reporting it, so the claim is empty.",
    },

    /* --------------------------------------------- stage 3: still the mill */
    {
      kind: "response",
      id: "mill",
      title: "Still the mill",
      minutes: 5,
      instruction:
        "Last stage, Agent. A new fake is going round, and this one is about Grace's own school. She's forwarded it to you. Help her stop it, one step at a time.",
      voice: "/audio/wren/m17-ext-s3.mp3",
      friend: "Grace",
      forwarded: {
        fromName: "Screenshot of the school's account",
        address: "forwarded round the Year 8 chat",
        body: "SCHOOL IS CLOSED TOMORROW. A pipe has burst in the main hall. Please tell everyone!",
      },
      friendSays: "Everyone's sharing it. Should I send it to my cousin's chat too, just in case?",
      steps: [
        {
          id: "hold",
          prompt: "It's in three group chats already. What's Grace's first move?",
          options: [
            {
              text: "Forward it, but add: might be fake",
              outcome: "The screenshot travels on, with her name on it now.",
              why: "A question mark on top still delivers the fake. Check before anything moves.",
            },
            {
              text: "Hold it, and check it before anything else",
              correct: true,
              outcome: "The screenshot stops with her. Nothing moves until she knows.",
              why: "Right. Every share she skips is one less push for the mill.",
            },
            {
              text: "Zoom right in on the screenshot to look for pixel flaws",
              outcome: "She finds nothing. A typed screenshot can be perfect.",
              why: "Pixel hunting is a race you lose. Check the claim, not the image.",
            },
            {
              text: "Run a poll in the chat: real or fake?",
              outcome: "Forty more people see the screenshot, and vote.",
              why: "Truth isn't a vote. A poll just shows the fake to more people.",
            },
          ],
          log: "Held it. Nothing forwarded.",
        },
        {
          id: "chatbot",
          prompt: "She asks an AI chatbot. It answers straight away: Yes, the school announced it this morning. What now?",
          options: [
            {
              text: "Trust it, it sounded completely sure",
              outcome: "She nearly shares it. The chatbot was certain, and wrong.",
              why: "It sounds the same when it's right and when it's wrong.",
            },
            {
              text: "Ask it again until it says something different",
              outcome: "It says no this time. Now she has two answers, and no proof.",
              why: "Asking twice proves nothing. The check happens outside the chatbot.",
            },
            {
              text: "Treat it as a lead, and check the school's own site",
              correct: true,
              outcome: "She opens the school's own website and app in a second tab.",
              why: "Right. AI hands her clues to check, never the final answer.",
            },
            {
              text: "Post the chatbot's answer in the group chat as proof",
              outcome: "Now the fake has a robot vouching for it.",
              why: "A chatbot's answer isn't proof. Posting it spreads the fake further.",
            },
          ],
          log: "Used the chatbot for a lead, then checked the real source.",
        },
        {
          id: "correct",
          prompt: "The school's own app has a message from tonight: All lessons as normal tomorrow. The chat is still sharing the fake. What does she post?",
          options: [
            {
              text: "The correction, with the fake screenshot attached, so everyone knows which one",
              outcome: "Everyone who hadn't seen the fake sees it now, with a caption on top.",
              why: "A correction should never carry the fake with it.",
            },
            {
              text: "Everyone who shared this is part of the problem",
              outcome: "People get defensive, and some share it again to argue.",
              why: "Shame makes people defend the fake. Kind wins.",
            },
            {
              text: "Nothing, it will die down on its own",
              outcome: "It doesn't. A few people stay at home tomorrow, and get into trouble.",
              why: "Fakes don't fade by themselves. A calm correction can stop them.",
            },
            {
              text: "A kind note in plain text: it's fake, the school app says lessons as normal",
              correct: true,
              outcome: "People stop forwarding. Nobody's shamed, and the fake isn't shown again.",
              why: "Right. No image, no shame, and the real source named. That takes the pushes away from the mill.",
            },
          ],
          log: "Posted a kind correction, in plain text, with no image.",
        },
        {
          id: "adult",
          prompt: "The fake used her school's name. Who else needs to know?",
          options: [
            {
              text: "A teacher, quietly, and the app's report button",
              correct: true,
              outcome: "The school hears it from her, not the chat, and the post gets checked.",
              why: "Right. An adult in the loop, and the report goes to the people who can take it down.",
            },
            {
              text: "Nobody, she has already posted the correction",
              outcome: "The school never finds out the fake used its name.",
              why: "The correction helped the chat. The school still needs to know.",
            },
            {
              text: "Everyone, with the name of whoever she thinks made it",
              outcome: "A pile-on starts, and the fake gets shared again along with it.",
              why: "Naming and shaming spreads it further. Leave that to the school.",
            },
            {
              text: "Make a fake screenshot back, to teach the joker a lesson",
              outcome: "Now there are two fakes, and one of them is hers.",
              why: "Never answer a fake with a fake. That keeps the mill turning.",
            },
          ],
          log: "Told a teacher, and reported the post.",
        },
      ],
      solved:
        "Mill stilled. Nothing forwarded, the chatbot used for a lead, a kind correction with no image, and a teacher in the loop. The truth is still standing, Agent.",
    },
  ],

  /* Shown in this order, never shuffled. The right one sits fourth, first,
   * third, second and fourth; content.test.ts keeps it varied. */
  reflection: [
    {
      q: "The singer's screenshot had no pixel clues at all. So how could you tell?",
      skill: "Who benefits",
      options: [
        { text: "Screenshots of singers are always fakes", reason: "Not always. But a screenshot is a claim, and claims get checked." },
        { text: "The colours in it were slightly off", reason: "Nothing was off. Fakes can be perfect now. That's why pixels are a dead end." },
        { text: "Famous singers never post on social media", reason: "They do. That's what makes a fake one believable." },
        { text: "By asking who gains if you believe it", correct: true, reason: "Right. Every fake has a customer. Find the customer, find the fake." },
      ],
    },
    {
      q: "Why did twelve reviews with the same words count against the game, not for it?",
      skill: "Reviews made to order",
      options: [
        { text: "Real players don't all write one sentence", correct: true, reason: "Right. Copied words mean one writer and many accounts. Reviews get bought by the bucket." },
        { text: "Twelve reviews is far too few for any real game", reason: "The number isn't it. The matching words are." },
        { text: "Five-star reviews are always fake", reason: "Plenty are real. A flood of identical ones isn't." },
        { text: "The game was too new for reviews", reason: "New games can have real reviews. These ones were copied." },
      ],
    },
    {
      q: "Why does PixelPlay's own news page beat the linked site's About page?",
      skill: "Read sideways",
      options: [
        { text: "It has better pictures and a much nicer design", reason: "Design proves nothing. Where it comes from does." },
        { text: "About pages are always written by robots", reason: "People write them, and they write whatever they like." },
        { text: "It's outside the claim, at the real source", correct: true, reason: "Right. The claim gets checked out in the world, not in its own house." },
        { text: "News pages update more often", reason: "How often isn't it. It's who runs the page." },
      ],
    },
    {
      q: "The chatbot sounded certain. Why did Grace still check the school's app?",
      skill: "AI gives leads",
      options: [
        { text: "Chatbots aren't allowed to talk about schools", reason: "They can talk about anything. That's part of the problem." },
        { text: "It sounds just as sure when it's wrong", correct: true, reason: "Right. Confidence is its style, not its homework. The second tab decides." },
        { text: "Chatbots only know about games", reason: "They answer anything, right or wrong. That's why she checks." },
        { text: "The app is faster than the chatbot", reason: "Speed isn't it. The app is the real source." },
      ],
    },
    {
      q: "Why did Grace's correction leave the screenshot out?",
      skill: "Stop it without spreading it",
      options: [
        { text: "Screenshots take far too long to send in a chat", reason: "Time isn't it. Attaching it would show the fake again." },
        { text: "The school asked her not to share it", reason: "Nobody asked. She left it out to stop the fake travelling." },
        { text: "Pictures get the whole chat in trouble", reason: "That isn't it. A correction just shouldn't carry the fake with it." },
        { text: "Attaching it shows the fake to more people", correct: true, reason: "Right. A correction should never deliver the thing it's correcting." },
      ],
    },
  ],

  debrief: {
    proved: [
      "You found six things made to order, three in the feeds and three in the reviews, by asking who benefits.",
      "You read sideways: four things that proved nothing, two leads, and three real checks that left the claim empty.",
      "You helped Grace still the mill: nothing forwarded, a lead checked, a kind correction, and a teacher told.",
    ],
    text: "Mill stilled, Agent. You asked who benefits, read sideways, and stopped a fake without spreading it or shaming anyone. GHOSTWRITER can write anything he likes. You check it in a second tab. Extension done.",
    voice: "/audio/wren/m17-ext-debrief.mp3",
  },
};
