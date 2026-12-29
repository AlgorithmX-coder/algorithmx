/* Case 020 Extension: The Last Board (Cyber Explorers, ages 11-14).
 *
 * Optional, about 15 minutes, offered once Case 020 (Signal Zero) is
 * closed. The finale, so like the case it teaches nothing new: one last
 * mixed case, drawing on skills from across the whole course. Before he was
 * handed over, the coordinator queued one last campaign, and it's aimed at
 * the Agent. Entirely new evidence, a step harder than the case:
 *   - true details are bait, never proof (recon, Cases 004, 016, 019); a
 *     friend on a new account is checked another way (Cases 007, 010); never
 *     sign in from a link (Case 001); a code is a key (Case 011); fear, a
 *     clock and secrecy are levers (Cases 001, 006, 018); a free prize with a
 *     clock is a hook (Case 002); a quiz asking for a birthday and a first
 *     pet is collecting reset answers (Cases 004, 013); a screenshot is a
 *     claim, checked in a second tab (Case 017);
 *   - read the whole board: one clue alone is noise; shared timing, tools
 *     (the same site, by the two-chunk rule), targets and goal point to one
 *     hand; follow the benefit (Case 020);
 *   - finish it right: no breaking in, no hitting back, clean evidence to
 *     the proper authorities; skills don't make you good, the Code does
 *     (Cases 018, 020).
 * Everything is pretend. GameHub is the course's own; Ms Okafor, the
 * trainees and every address here are made up.
 *
 * FACT TABLE (every stage, hint and debrief line is written from this):
 *   Stage 1, doc 1, a DM from a new account that says it's WREN, with a
 *   link (ultra-rewards-desk.net/files). Giveaways 5: it's WREN on a new
 *   account, the old one hacked; sign in at the link to move your case files
 *   across; send the code that comes to your phone; before midnight, or the
 *   coordinator's people wipe them; don't mention this to anyone at ARC.
 *   True but no proof 2: congratulations on closing all twenty cases; your
 *   new rank came through today. Doc 2, the trainees' group chat the same
 *   evening, with a link (ultra-rewards-desk.net/claim). Bait 3: every agent
 *   who closed Case 020 wins a GameHub gift card, claim at the link before
 *   midnight; a quiz asking for your birthday and first pet's name; a
 *   screenshot of a post from WREN saying ARC shuts down tonight. Normal 3:
 *   Ms Okafor's training notes for Monday are on the ARC board as normal;
 *   did anyone else find the last boss hard; football at lunch tomorrow.
 *   Stage 2, the board: the DM, the prize post, the quiz and the
 *   screenshot. One hand 4: all four went out within the same five minutes;
 *   the DM's link and the prize link both end in ultra-rewards-desk.net;
 *   every one went to trainees who closed Case 020 this week; each one wants
 *   something that opens an account (a code, a sign-in, reset answers).
 *   Noise 4: an advert for cheap trainers sent to millions last spring; a
 *   trainee's tablet froze in a game last week; a real GameHub email from
 *   last month about a new level, sent to every player; a dentist reminder
 *   sent to the wrong person.
 *   Stage 3, three calls: the campaign traced to the system sending it
 *   (could break in and switch it off; hand clean evidence to the proper
 *   authorities); a taunt from an unknown account, hit back, prove it
 *   (don't reply, keep it for the file); a brilliant trainee says being
 *   this clever means the rules don't apply (skills don't make you good,
 *   the Code does).
 *
 * WREN says the briefing, each stage's instruction and the closing line,
 * word for word as written here (scripts/wren-voice-scripts/mission20ext.mjs),
 * and every piece of answer feedback and each debrief question (voice.ts
 * builds those lines from this file; content.test.ts checks them against the
 * script). Spoken text follows scripts/lint-wren-voice-scripts.mjs: no quote
 * marks, no handles or symbols, no capitals for stress, short sentences, and
 * no spoken line opens on a name. */

import type { ExplorersExtension } from "./types";

export const CASE20_EXTENSION: ExplorersExtension = {
  caseNo: 20,
  caseId: "explorers-m20",
  title: "The Last Board",
  minutes: 15,
  solidify: "One last mixed case from across the whole course: bait built from true details about you, a board to read for one hand, and three last calls to finish it right. Nothing new, a step harder.",
  skills: [
    "True details are bait, never proof: the basics still give a lure away",
    "Read the whole board: shared clues point to one hand, one clue alone is noise",
    "Finish it right: evidence handed over, no hitting back, the Code kept",
  ],

  briefing: {
    text: "Welcome back, Agent. You closed Signal Zero, but the coordinator left one last campaign queued up, and it's aimed at you. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",
    voice: "/audio/wren/m20-ext-briefing.mp3",
    plan: [
      "The last lure: tap every giveaway in bait built from true details about you.",
      "Read the board: sort eight clues. One hand, or just noise?",
      "Finish it right: three last calls. Make each one, then say why.",
    ],
  },

  stages: [
    /* --------------------------------------------- stage 1: the last lure */
    {
      kind: "spot",
      id: "lure",
      title: "The last lure",
      minutes: 5,
      instruction:
        "First, the last lure. It's built from true things about you, so it will feel real. Tap every line that gives it away, then do the same in the trainee group chat.",
      voice: "/audio/wren/m20-ext-s1.mp3",
      docs: [
        {
          id: "dm",
          app: "DIRECT MESSAGE · A NEW ACCOUNT",
          from: "says it's WREN",
          ask: "It knows a lot about you. Tap every line that gives it away.",
          tellLabel: "Giveaway",
          fineLabel: "True, but no proof",
          link: "ultra-rewards-desk.net/files",
          lines: [
            { id: "new", text: "It's WREN. I'm on a new account, because my old one was hacked.", tell: true, why: "A new account is the oldest cover there is. Anyone can claim to be anyone. Check another way, through ARC itself." },
            { id: "cases", text: "Congratulations on closing all twenty cases.", why: "True, and that's the trap. Real details lower your guard, but they prove nothing about who sent them." },
            { id: "sign", text: "Sign in at the link to move your case files across.", tell: true, why: "A sign-in link, from a new account. Never sign in from a link. Go to the real app yourself." },
            { id: "rank", text: "Your new rank came through today.", why: "True again. Knowing things about you isn't the same as being someone you trust." },
            { id: "code", text: "Then send me the code that comes to your phone.", tell: true, why: "A code is a key. Nobody real ever asks for it, not even WREN." },
            { id: "clock", text: "Do it before midnight, or the coordinator's people wipe them.", tell: true, why: "Fear and a clock, together. The rush is there to stop you checking." },
            { id: "secret", text: "Don't mention this to anyone at ARC. They're being watched.", tell: true, why: "Secrecy cuts you off from the people who would check. That's a lever, not a reason." },
          ],
          done: "Five giveaways: the new account, the link, the code, the clock and the secret. The true details were the bait. Now the trainee group chat, where the same campaign is busy.",
        },
        {
          id: "chat",
          app: "GROUP CHAT · ARC TRAINEES",
          from: "the same evening",
          ask: "Six posts in the trainees' chat. Tap every post that's bait.",
          tellLabel: "Bait",
          fineLabel: "Normal",
          link: "ultra-rewards-desk.net/claim",
          lines: [
            { id: "prize", text: "Every agent who closed Case 020 wins a GameHub gift card! Claim it at the link before midnight.", tell: true, why: "A prize for everyone, a link and a clock. That's the oldest hook there is." },
            { id: "notes", text: "Ms Okafor: training notes for Monday are on the ARC board, as normal.", why: "An ordinary note, pointing to the place you already use. It asks for nothing." },
            { id: "quiz", text: "Fun quiz! Which agent are you? Reply with your birthday and your first pet's name.", tell: true, why: "Birthdays and first pets are the answers to reset questions. That quiz is building a file on you." },
            { id: "hard", text: "Did anyone else find the last boss really hard?", why: "Just a trainee chatting. Nothing to tap, and nothing to send." },
            { id: "shot", text: "A screenshot of a post from WREN: ARC is shutting down tonight.", tell: true, why: "A screenshot is a claim, never proof. Check ARC's own page in a second tab." },
            { id: "football", text: "Football's on at lunch tomorrow, if anyone wants a game.", why: "Plans for lunch. It wants nothing from anyone." },
          ],
        },
      ],
      solved:
        "Three more: the prize, the quiz and the screenshot. The other three posts were just trainees being trainees. That's eight giveaways in one evening. Time to read the board.",
    },

    /* --------------------------------------------- stage 2: read the board */
    {
      kind: "sort",
      id: "board",
      title: "Read the board",
      minutes: 5,
      instruction:
        "Now the board. Is tonight's bait one campaign, or a coincidence? Sort every clue. Does it point to one hand, or is it just noise?",
      voice: "/audio/wren/m20-ext-s2.mp3",
      context: {
        title: "Tonight's bait",
        lines: [
          "The DM that says it's WREN, on a new account, with a link",
          "The prize post in the trainees' chat, with a link",
          "The quiz that asks for birthdays and first pets",
          "The screenshot that says ARC is shutting down tonight",
        ],
      },
      noun: "clues",
      bins: [
        { id: "onehand", label: "One hand", hint: "a shared time, tool, target or goal" },
        { id: "noise", label: "Just noise", hint: "nothing in common with tonight" },
      ],
      items: [
        {
          id: "window",
          meta: "WHEN THEY WENT OUT",
          text: "All four went out within the same five minutes",
          bin: "onehand",
          why: "One tight window. Four messages, one schedule.",
          hint: "Is this something they share, or something on its own?",
        },
        {
          id: "site",
          meta: "WHERE THEY POINT",
          text: "The DM and the prize post both point to ultra-rewards-desk.net",
          bin: "onehand",
          why: "The same last two chunks, so the same owner. One site is behind both.",
          hint: "Read the two chunks. Do these two share an owner?",
        },
        {
          id: "targets",
          meta: "WHO GOT THEM",
          text: "Every one went to trainees who closed Case 020 this week",
          bin: "onehand",
          why: "The same targets, picked off one list. That's a plan, not luck.",
          hint: "Were these sent to just anyone, or to a chosen few?",
        },
        {
          id: "goal",
          meta: "WHAT THEY WANT",
          text: "A code, a sign-in, reset answers: each one opens an account",
          bin: "onehand",
          why: "Follow the benefit. Every road leads into your account, so it all pays into one pocket.",
          hint: "Ask who gains. Do they all want the same kind of thing?",
        },
        {
          id: "trainers",
          meta: "SPAM FOLDER · last spring",
          text: "An advert for cheap trainers, sent to millions of people",
          bin: "noise",
          why: "Months ago, sent to everyone, and wanting nothing from ARC. That's noise.",
          hint: "Does it share a time, a tool or a target with tonight's four?",
        },
        {
          id: "freeze",
          meta: "A TRAINEE'S TABLET",
          text: "It froze in the middle of a game last week. A restart fixed it.",
          bin: "noise",
          why: "One glitch, on its own. Nothing ties it to the others.",
          hint: "Is this one thing on its own, or part of a pattern?",
        },
        {
          id: "level",
          meta: "A REAL EMAIL · gamehub.com",
          text: "GameHub announcing a new level, sent last month to every player",
          bin: "noise",
          why: "Real, a month old, and sent to every player. It shares nothing with tonight.",
          hint: "Real or not, does it share a time, a site or a target with tonight?",
        },
        {
          id: "dentist",
          meta: "A TEXT MEANT FOR SOMEONE ELSE",
          text: "A reminder about a dentist appointment, sent to the wrong person",
          bin: "noise",
          why: "A mix-up, sent to one person, asking for nothing. That's noise.",
          hint: "Is this part of tonight, or just a mix-up?",
        },
      ],
      solved:
        "Board read. Four clues share a time, a site, a target list and a goal. Four are just noise. Tonight's bait is one campaign, run by one hand.",
    },

    /* --------------------------------------------- stage 3: finish it right */
    {
      kind: "verdict",
      id: "finish",
      title: "Finish it right",
      minutes: 5,
      instruction:
        "Last stage, Agent, and the last calls of the programme. Make each one the way an analyst would, then pick the reason why.",
      voice: "/audio/wren/m20-ext-s3.mp3",
      noun: "call",
      ask: "What's the analyst's move?",
      right: "Right. Now, why?",
      items: [
        {
          id: "system",
          evidence: {
            meta: "YOUR ARC CONSOLE",
            text: "You've traced tonight's campaign to the system sending it. You could break in and switch it off yourself, right now.",
          },
          choices: [
            { text: "Break in and switch it off, it's a crook's system" },
            { text: "Hand clean evidence to the proper authorities", correct: true },
            { text: "Post the system's details, so others can attack it" },
          ],
          hint: "Not quite. Think about the Code. It doesn't switch off for a crook.",
          reasons: [
            { text: "Switching off a crook's system is always allowed", why: "It isn't, without permission. The Code holds against crooks too." },
            { text: "Writing it up takes longer, so it matters less", why: "Slower, maybe. But clean evidence is how the case actually stands up." },
            { text: "Breaking in to stop a rule-breaker makes two", correct: true, why: "Right. Clean evidence goes to the people whose job it is. You never become what you're fighting." },
            { text: "Systems like that can't be switched off", why: "Maybe they can. That isn't why. The reason is who you would become." },
          ],
        },
        {
          id: "taunt",
          evidence: {
            meta: "A MESSAGE FROM AN UNKNOWN ACCOUNT",
            text: "We're the same, you and me. Same skills. Go on, hit back. Prove it.",
          },
          choices: [
            { text: "Hit back once, to prove you're better" },
            { text: "Reply, and argue it out" },
            { text: "Don't reply. Keep it for the file", correct: true },
          ],
          hint: "Not quite. Ask yourself who wants you to hit back.",
          reasons: [
            { text: "Hitting back is the trap, it makes you like them", correct: true, why: "Right. The temptation is the trap. Keep the message as evidence, and stay who you are." },
            { text: "Arguing will make the account give up and go away", why: "It won't. Every reply keeps them talking, and tells them you're listening." },
            { text: "Unknown accounts can't be reported", why: "They can. Keeping the message means it goes in the file, and gets reported." },
            { text: "You might lose, so it's safer not to try", why: "Winning isn't the point. Hitting back is wrong, whoever wins." },
          ],
        },
        {
          id: "clever",
          evidence: {
            meta: "THE TRAINEES' CHAT",
            text: "A brilliant trainee posts: honestly, being this clever means the rules don't apply to us.",
          },
          choices: [
            { text: "Say skills don't make you good, the Code does", correct: true },
            { text: "Agree with them, the best agents have earned it" },
            { text: "Ignore it, it's only a joke after all" },
          ],
          hint: "Not quite. Silence or agreement lets the idea stand. Say what is true.",
          reasons: [
            { text: "Clever people always end up getting caught", why: "Getting caught isn't the point. The idea itself is the danger." },
            { text: "Rules only matter for people who aren't skilled", why: "That's the exact lie the coordinator told himself. The rules apply to everyone." },
            { text: "The trainee might be in trouble for posting it", why: "Maybe, but trouble isn't the point. Think about where that idea leads." },
            { text: "That idea is how a trained analyst turned bad", correct: true, why: "Right. The coordinator trained where you trained. Skill is what you can do. The Code is what you will do." },
          ],
        },
      ],
      solved:
        "Three calls, all made right. Evidence handed over, the taunt kept for the file, and the Code said out loud. You finished it the way an analyst does.",
    },
  ],

  /* Shown in this order, never shuffled. The right one sits fourth, second,
   * first, third and fourth; content.test.ts keeps it varied. */
  reflection: [
    {
      q: "The message knew your cases and your new rank. Why wasn't that proof it came from WREN?",
      skill: "True details are bait",
      options: [
        { text: "WREN would never send a message at night", reason: "There's no rule about the time. The point is what it knew, and what it asked for." },
        { text: "Your rank is secret, so it must have guessed", reason: "It didn't guess. It knew true things, and true things are easy to collect." },
        { text: "It used too many words to be WREN", reason: "How long it is proves nothing. Real details can be in anything." },
        { text: "True details are the easiest bait there is", correct: true, reason: "Right. Knowing things about you is not the same as being someone you trust. Check another way." },
      ],
    },
    {
      q: "Why does asking for your code give a message away, whoever the sender says they are?",
      skill: "A code is a key",
      options: [
        { text: "Codes only work for one minute", reason: "However long they last, a code is a key. Nobody real asks for one." },
        { text: "A code is a key, and nobody real asks for it", correct: true, reason: "Right. The code is the second lock. Hand it over, and both locks are open." },
        { text: "Real people only ever ask for passwords, not codes", reason: "Nobody real asks for either. Both are keys." },
        { text: "Codes are sent by robots, not people", reason: "Who sends it doesn't matter. Who asks for it does." },
      ],
    },
    {
      q: "The frozen tablet was noise. Why weren't the four shared clues noise too?",
      skill: "Read the whole board",
      options: [
        { text: "Together, they point to one hand behind it all", correct: true, reason: "Right. Same time, same site, same targets, same goal. One clue is noise. Shared clues are a story." },
        { text: "They were all about Case 020, and noise never is", reason: "Noise can be about anything. It's what the clues share that matters." },
        { text: "They came from trainees, who never make mistakes", reason: "Everyone makes mistakes. And the clues weren't about trainees. They were about the bait." },
        { text: "Four of anything is always a pattern", reason: "Four things with nothing in common are still noise. Sharing is what counts." },
      ],
    },
    {
      q: "You could have switched the system off yourself. Why hand the evidence over instead?",
      skill: "Finish it right",
      options: [
        { text: "The platform would be cross if you did it", reason: "Feelings aren't the reason. The Code is." },
        { text: "Switching it off yourself would take too long", reason: "Speed isn't it. Breaking in is wrong, however fast." },
        { text: "Breaking in makes you a rule-breaker too", correct: true, reason: "Right. Fighting a rule-breaker by breaking the rules just makes two of them." },
        { text: "It's more fun to let somebody else do the work", reason: "It isn't about fun. It's about staying who you are." },
      ],
    },
    {
      q: "The coordinator trained where you trained. What does that teach you?",
      skill: "The Code",
      options: [
        { text: "Training is a waste of time", reason: "Not at all. Training plus the Code keeps you right." },
        { text: "Trained people never go bad, so he must be an outsider", reason: "He was one of ours. Training alone guarantees nothing." },
        { text: "The best way to stay good is to stop learning skills", reason: "Keep the skills. Keep the Code even harder." },
        { text: "Skills don't make you good. The Code does.", correct: true, reason: "Right. Staying good isn't something you finish. It's a choice you keep making, and you'll keep making it well." },
      ],
    },
  ],

  debrief: {
    proved: [
      "You found eight giveaways in one evening's bait, including a lure built from true details about you.",
      "You read the board: four clues pointed to one hand, and four were just noise.",
      "You finished it right: evidence handed over, no hitting back, and the Code said out loud.",
    ],
    text: "That's the last board, Agent. You saw through bait built from your own story, read the pattern, and finished it the way an analyst does. The skills made you capable. The Code made you trustworthy. Extension done.",
    voice: "/audio/wren/m20-ext-debrief.mp3",
  },
};
