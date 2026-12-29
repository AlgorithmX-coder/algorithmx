/* Case 013 Extension: Side Door Sweep (Cyber Explorers, ages 11-14).
 *
 * Optional, about 15 minutes, offered once Case 013 (Backdoors) is closed.
 * Dylan's password is strong, so SKELETON KEY has gone looking for side
 * doors. Entirely new evidence, a step harder than the case, and ONLY the
 * skills of this case and the ones before it:
 *   - recovery is the back door: security questions assume your life is a
 *     secret, but public posts answer them (Case 004's crumbs);
 *   - answers must be unguessable, not true: made-up nonsense, DIFFERENT
 *     nonsense for every question, saved in the vault (Case 011);
 *   - recovery contacts stay fresh and your own: a current email with its
 *     second lock on, a current number checked every year; stale ones get
 *     claimed, and an empty slot locks you out;
 *   - every signed-in device is an open door: walking away doesn't sign you
 *     out, so forgotten sessions are signed out, and a stranger's session is
 *     reported, then everything is signed out once.
 * Everything is pretend. PixelPlay, GameHub and SnugVault are the course's
 * own; Dylan, his grandad, Pickle and Larch Close are made up.
 *
 * FACT TABLE (every stage, hint and debrief line is written from this):
 *   Dylan's front door holds (a strong password), so SKELETON KEY clicks
 *   Forgot password. The reset questions: first pet, first school, the
 *   street you grew up on.
 *   Stage 1, doc 1, six public posts. Answer one 3: Pickle the tortoise, his
 *   first pet; his first day at primary school, the school's name on his
 *   jumper; goodbye Larch Close, eleven years on one street. No answer 3:
 *   rain and football, quiz night on Friday, a swimming personal best.
 *   Doc 2, his answers, made-up ones saved in his vault. Door open 4:
 *   GameHub first pet Pickle (true, posted); music app street Larch Close
 *   (true, posted); PixelPlay first pet and first school both
 *   orbit-marmalade-58 (the same nonsense twice). Holds 2: email first
 *   school velvet-compass-31; photo app first pet harbour-teacup-77.
 *   Stage 2, three slots. His school email closes when he leaves in July.
 *   He got a new number in September; his accounts still have the old one.
 *   His own email has its second lock on and he checks it every day. His
 *   vault keeps every made-up answer. Holds: his own email; the new number
 *   with a yearly check; the vault.
 *   Stage 3, seven devices signed in to his email. Keep 2: this phone (just
 *   now), home laptop (yesterday). Sign out 3: a school library computer
 *   (last Tuesday, homework club), his old phone (May, in a drawer),
 *   Grandad's tablet (August, on holiday). Report 2: an unknown computer in
 *   a town he has never been to (two hours ago), an unknown phone at three
 *   this morning while he was asleep.
 *
 * WREN says the briefing, each stage's instruction and the closing line,
 * word for word as written here (scripts/wren-voice-scripts/mission13ext.mjs),
 * and every piece of answer feedback and each debrief question (voice.ts
 * builds those lines from this file; content.test.ts checks them against the
 * script). Spoken text follows scripts/lint-wren-voice-scripts.mjs: no quote
 * marks, no handles or symbols, no capitals for stress, short sentences, and
 * no spoken line opens on a name. */

import type { ExplorersExtension } from "./types";

export const CASE13_EXTENSION: ExplorersExtension = {
  caseNo: 13,
  caseId: "explorers-m13",
  title: "Side Door Sweep",
  minutes: 15,
  solidify: "Public posts that answer private questions, a recovery path to harden slot by slot, and a list of forgotten sessions. The same skills as the case, a step harder.",
  skills: [
    "Public crumbs answer private questions",
    "Answers must be unguessable, not true, and contacts kept fresh",
    "Every signed-in device is an open door",
  ],

  briefing: {
    text: "Welcome back, Agent. You closed Backdoors, but SKELETON KEY has picked a new target. Dylan's password is strong, so he's gone looking for side doors. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",
    voice: "/audio/wren/m13-ext-briefing.mp3",
    plan: [
      "The crumb chain: find the posts that answer reset questions, then the answers that still leave a door open.",
      "Harden the side door: pick what holds in three recovery slots, and say why.",
      "The device sweep: sort every signed-in device. Keep it, sign it out, or report it.",
    ],
  },

  stages: [
    /* --------------------------------------------- stage 1: the crumb chain */
    {
      kind: "spot",
      id: "crumbs",
      title: "The crumb chain",
      minutes: 5,
      instruction:
        "The front door holds, Agent. So SKELETON KEY has clicked forgot password on Dylan's accounts. First, find every post that answers a reset question. Then check the answers Dylan has set.",
      voice: "/audio/wren/m13-ext-s1.mp3",
      docs: [
        {
          id: "posts",
          app: "DYLAN'S PUBLIC POSTS",
          from: "anyone can see these",
          ask: "The reset page asks three questions: first pet, first school, and the street you grew up on. Tap every post that answers one.",
          tellLabel: "Answers one",
          fineLabel: "No answer",
          lines: [
            { id: "pet", text: "Six years with Pickle today! Best tortoise, and my first ever pet.", tell: true, why: "First pet, answered. Pickle is right there in the post, for anyone to read." },
            { id: "rain", text: "Rain again. Football's off, so it's video games all afternoon.", why: "Annoying, but it answers none of the three questions." },
            { id: "school", text: "Throwback to my first day at primary school. You can read the school's name on my jumper!", tell: true, why: "First school, answered by a photo. The name on his jumper is all SKELETON KEY needs." },
            { id: "quiz", text: "Who's coming to the quiz night on Friday?", why: "A plan for Friday answers no reset question. It's fine to leave." },
            { id: "street", text: "Goodbye, Larch Close! Eleven years on one street, and now we're moving.", tell: true, why: "The street he grew up on, in his own words. Anyone can read it off the post." },
            { id: "swim", text: "New personal best at the swimming gala!", why: "Something to be proud of, and no help with any of the three questions." },
          ],
          done: "Three posts, three answers. Pet, school and street, all public. The questions assumed Dylan's life was a secret, but it's posted. Now, check his answers.",
        },
        {
          id: "answers",
          app: "SECURITY ANSWERS · DYLAN'S ACCOUNTS",
          from: "set by Dylan",
          ask: "Dylan is swapping his true answers for made-up ones, and saving each one in his vault. Tap every answer that still leaves a side door open.",
          tellLabel: "Door open",
          fineLabel: "Holds",
          lines: [
            { id: "gh", text: "GameHub · first pet: Pickle", tell: true, why: "The true answer, and it's in his posts. That door is wide open." },
            { id: "pp1", text: "PixelPlay · first pet: orbit-marmalade-58", tell: true, why: "Made up, which is good. But it's the same nonsense as his first school answer. One leak and both fall together." },
            { id: "mail", text: "Email · first school: velvet-compass-31", why: "Made up, used once, and saved in his vault. Nobody can find that in his posts." },
            { id: "pp2", text: "PixelPlay · first school: orbit-marmalade-58", tell: true, why: "Same nonsense as his first pet answer. Nonsense works, but each question needs its own." },
            { id: "music", text: "Music app · street you grew up on: Larch Close", tell: true, why: "True, and he posted it when he moved. SKELETON KEY just reads it off his post." },
            { id: "photos", text: "Photo app · first pet: harbour-teacup-77", why: "Nonsense that's used nowhere else. The tortoise post can't help anyone here." },
          ],
        },
      ],
      solved:
        "Four side doors still open: two true answers from his posts, and one nonsense answer used twice. Different nonsense for every question, saved in the vault. Then the crumbs open nothing.",
    },

    /* --------------------------------------------- stage 2: harden the side door */
    {
      kind: "verdict",
      id: "recovery",
      title: "Harden the side door",
      minutes: 4,
      instruction: "Now harden the recovery path itself. Each slot has three choices. Pick the one that holds, then pick the reason why.",
      voice: "/audio/wren/m13-ext-s2.mp3",
      context: {
        title: "Dylan's recovery path",
        lines: [
          "His school email closes when he leaves the school in July.",
          "He got a new number in September. His accounts still have the old one.",
          "His own email has its second lock on, and he checks it every day.",
          "His password manager's vault keeps every made-up answer.",
        ],
      },
      noun: "slot",
      ask: "Which one holds?",
      right: "Right. Now, why?",
      items: [
        {
          id: "email",
          evidence: {
            meta: "SLOT 1 · THE RECOVERY EMAIL",
            text: "Where his accounts send a reset message if he forgets a password.",
          },
          choices: [
            { text: "His school email, which works fine today" },
            { text: "His own email, with its second lock on", correct: true },
            { text: "A brand new email that he never checks" },
          ],
          hint: "Not quite. Picture a reset message arriving there next year. Who would see it?",
          reasons: [
            { text: "It's current, watched, and double locked", correct: true, why: "Right. Fresh, watched and double locked. Recovery flows through his strongest room." },
            { text: "School emails are run by teachers, so they're safest", why: "Safe today, gone in July. Then the reset goes nowhere, or to whoever gets the address next." },
            { text: "A secret address nobody knows can't be attacked", why: "Secret, but never checked. Nobody would notice a reset arriving there." },
            { text: "Any email in his name will do", why: "His name isn't enough. A stale address is a door someone else can claim." },
          ],
        },
        {
          id: "phone",
          evidence: {
            meta: "SLOT 2 · THE RECOVERY PHONE",
            text: "Where reset codes go by text message. His accounts still have the old number from before September.",
          },
          choices: [
            { text: "Leave the old number, it's only a backup" },
            { text: "Remove the phone from every account" },
            { text: "The new number, with a yearly check", correct: true },
          ],
          hint: "Not quite. Think about who could have that old number now, and what a backup is for.",
          reasons: [
            { text: "Old numbers stop working, so they're harmless", why: "They don't stop working. They get given to someone new, and that person gets the codes." },
            { text: "Phones beat emails every time", why: "Neither is always safer. A current one beats a stale one, every time." },
            { text: "Contacts go stale quietly, so check them", correct: true, why: "Right. Current, and checked every year. Old numbers get handed to strangers." },
            { text: "Without a phone, nobody can reset anything", why: "Nobody, including Dylan. One lost email would lock him out for good. Backups need backups." },
          ],
        },
        {
          id: "answers",
          evidence: {
            meta: "SLOT 3 · WHERE THE MADE-UP ANSWERS LIVE",
            text: "Dylan now has a different nonsense answer for every question on every account.",
          },
          choices: [
            { text: "In his password manager's vault", correct: true },
            { text: "In his own memory" },
            { text: "In a note on his phone called answers" },
          ],
          hint: "Not quite. Picture him needing one of these answers in a year. Or someone else reading it.",
          reasons: [
            { text: "He'll never need them, so it doesn't matter", why: "He might, the day he forgets a password. That's what recovery is for." },
            { text: "Notes apps lock themselves when the phone sleeps", why: "A notes file opens for anyone who gets into the phone." },
            { text: "Made-up answers are easy to remember", why: "Not dozens of them. Nonsense is hard to remember. That's why the vault keeps it." },
            { text: "It's sealed, and he can always find them", correct: true, why: "Right. Unfindable and unforgettable. The vault remembers the lies for him." },
          ],
        },
      ],
      solved:
        "Side door hardened. An email that's current and double locked, a number that's checked every year, and every made-up answer sealed in the vault. The crumb file opens nothing now.",
    },

    /* --------------------------------------------- stage 3: the device sweep */
    {
      kind: "sort",
      id: "sweep",
      title: "The device sweep",
      minutes: 5,
      instruction:
        "Last stage, Agent. One more kind of door: the session. Here's every device still signed in to Dylan's email. Sort each one. Keep it, sign it out, or report it.",
      voice: "/audio/wren/m13-ext-s3.mp3",
      context: {
        title: "What Dylan told you",
        lines: [
          "My phone and our home laptop are the only things I use every day.",
          "I went to homework club in the school library last Tuesday.",
          "My old phone has been in a drawer since May.",
          "I borrowed Grandad's tablet on holiday in August.",
          "I've never been to the town on that list, and I was fast asleep at three this morning.",
        ],
      },
      noun: "devices",
      bins: [
        { id: "keep", label: "Keep", hint: "it's Dylan, today" },
        { id: "out", label: "Sign it out", hint: "a door he forgot" },
        { id: "report", label: "Report it", hint: "a stranger is in" },
      ],
      items: [
        {
          id: "phone",
          meta: "THIS PHONE",
          text: "Signed in just now, in Dylan's hand",
          bin: "keep",
          why: "That's the phone he's holding. A device he uses every day stays signed in.",
          hint: "Check it against what Dylan told you. Does he use this every day?",
        },
        {
          id: "laptop",
          meta: "HOME LAPTOP",
          text: "Signed in yesterday, at home",
          bin: "keep",
          why: "The family laptop, used every day. That one is him.",
          hint: "Check what Dylan told you about the things he uses every day.",
        },
        {
          id: "library",
          meta: "SCHOOL LIBRARY COMPUTER",
          text: "Signed in last Tuesday, during homework club",
          bin: "out",
          why: "It was him, a week ago. Walking away doesn't sign you out. To the account, whoever sits there next is Dylan.",
          hint: "It was him once. But is that door still being used?",
        },
        {
          id: "oldphone",
          meta: "OLD PHONE",
          text: "Last used in May, now in a drawer",
          bin: "out",
          why: "His own phone, but a forgotten door. If it's lost or passed on, it opens his email. Sign it out.",
          hint: "It's his, but when did he last use it?",
        },
        {
          id: "grandad",
          meta: "GRANDAD'S TABLET",
          text: "Last used in August, on holiday",
          bin: "out",
          why: "A borrowed tablet, still holding his door open. His grandad is no threat, but the session should still close.",
          hint: "He knows this one well. But is he still using it?",
        },
        {
          id: "town",
          meta: "UNKNOWN COMPUTER",
          text: "Signed in two hours ago, from a town Dylan has never been to",
          bin: "report",
          why: "A stranger's session. Report it, so the platform sees who it was. Then sign out everywhere once.",
          hint: "Check what Dylan told you. Has he ever been to that town?",
        },
        {
          id: "night",
          meta: "UNKNOWN PHONE",
          text: "Signed in at three this morning, while Dylan was asleep",
          bin: "report",
          why: "Not him: he was fast asleep. A stranger's phone is inside his email. Report it.",
          hint: "Check what Dylan told you about three this morning.",
        },
      ],
      solved:
        "Swept. Two devices kept, three forgotten doors signed out, and two unknown sessions reported. Then one sign out everywhere, and he signs back in on his phone and laptop.",
    },
  ],

  /* Shown in this order, never shuffled. The right one sits second, fourth,
   * first, third and second; content.test.ts keeps it varied. */
  reflection: [
    {
      q: "Why did the tortoise post open a side door into GameHub?",
      skill: "Crumbs answer questions",
      options: [
        { text: "Tortoise posts always get far too many likes", reason: "Likes aren't the issue. The post answers a reset question." },
        { text: "It answers one of the reset questions", correct: true, reason: "Right. Questions about his life, answered by his feed. That's SKELETON KEY's back door." },
        { text: "Pet names make weak passwords", reason: "It wasn't his password. It was the answer to first pet, and the reset opens the door." },
        { text: "Posting about pets breaks the rules", reason: "Posting is allowed. The trouble is that his true answer was on GameHub." },
      ],
    },
    {
      q: "Two answers were made-up nonsense. Why were they still a door left open?",
      skill: "Different nonsense",
      options: [
        { text: "Nonsense answers are easy for the rig to guess", reason: "Not this kind. Random words are hard to guess. The trouble was using them twice." },
        { text: "Sites can see each other's answers", reason: "Sites don't share answers. The risk is one leak opening both." },
        { text: "Made-up answers are against the site's rules", reason: "Sites accept any answer. The robot never checks that it's true." },
        { text: "The same nonsense was used for both", correct: true, reason: "Right. One leak and both questions fall together. Different nonsense for each." },
      ],
    },
    {
      q: "The school email works today. Why is it still the wrong recovery email?",
      skill: "Fresh recovery contacts",
      options: [
        { text: "It closes in July, and then it's stale", correct: true, reason: "Right. A closed address can't get the reset, or someone else gets it. Recovery needs a door that stays fresh." },
        { text: "Teachers read every reset message that arrives", reason: "That isn't what makes it wrong. July is." },
        { text: "School emails can't get messages from games", reason: "They can. It's when the address closes that matters." },
        { text: "It's too long to type", reason: "He never types it. The site sends to it." },
      ],
    },
    {
      q: "The library session was Dylan's own. Why sign it out?",
      skill: "Sessions stay open",
      options: [
        { text: "Library computers delete everything each night", reason: "Some might, but nothing on the list says so. Until it's signed out, the door is open." },
        { text: "The librarian asks everyone to do it", reason: "Nobody asked. The session itself is the risk." },
        { text: "It's open for whoever sits there next", correct: true, reason: "Right. Walking away doesn't sign you out. Only signing out does." },
        { text: "Every device he uses gets signed out weekly", reason: "Not his phone or laptop. Only the doors he isn't using." },
      ],
    },
    {
      q: "Why report the unknown phone, not just sign it out?",
      skill: "Report the stranger",
      options: [
        { text: "Reporting it switches the stranger's phone off", reason: "It can't reach the stranger's phone. It tells the platform what happened." },
        { text: "It shows the platform who got in", correct: true, reason: "Right. The report gives the platform the stranger's trail. Then sign out everywhere, once." },
        { text: "Signing out never works", reason: "It does work. Reporting adds what signing out can't: a warning." },
        { text: "Reporting gets Dylan's old password back", reason: "Passwords aren't sent back. The report is about the stranger." },
      ],
    },
  ],

  debrief: {
    proved: [
      "You found the three posts that answered Dylan's reset questions, and the four answers that still left a door open.",
      "You hardened his side door: a fresh, double-locked email, a checked number, and every made-up answer in the vault.",
      "You swept his devices: two kept, three forgotten doors signed out, and two unknown sessions reported.",
    ],
    text: "Side door slammed, Agent. You traced the crumbs, hardened the recovery path, and swept every forgotten session. SKELETON KEY can walk round the back, but there's nothing left to open. Extension done.",
    voice: "/audio/wren/m13-ext-debrief.mp3",
  },
};
