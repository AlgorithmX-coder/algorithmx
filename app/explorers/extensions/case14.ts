/* Case 014 Extension: Unwrapped (Cyber Explorers, ages 11-14).
 *
 * Optional, about 15 minutes, offered once Case 014 (Trojan) is closed.
 * GHOSTWRITER is wrapping presents again, and Noah's new tablet is full of
 * them. Entirely new evidence, a step harder than the case, and ONLY the
 * skills of this case and the ones before it:
 *   - an app is a set of powers: ask whether each power matches what the
 *     app actually does. Even store apps can ask for too much, and a power
 *     that sounds scary (a microphone) can be exactly right for the job;
 *   - malware arrives dressed as what you want (free premium, a patch, an
 *     unlock), so read the address, not the offer: the owner is the two
 *     chunks before the first single slash (Case 001);
 *   - no real app asks you to switch off your protection; there is no safe
 *     peek; delete the trap, report the post with the platform's own report
 *     button, and warn without passing the link on;
 *   - updates are armour: a security fix means the hole is already public,
 *     so it goes on that night.
 * Everything is pretend. PixelPlay and GameHub are the course's own; Noah,
 * the sticker maker, the voice notes app and every other address here are
 * made up.
 *
 * FACT TABLE (every stage, hint and debrief line is written from this):
 *   Noah has a new tablet.
 *   Stage 1, doc 1, a sticker maker (free, from the official store) turns
 *   your photos into stickers. Needs 2: your photos, storage for the
 *   stickers. Never needs 3: the contact list, an always-on microphone,
 *   reading and sending messages. Doc 2, a voice notes app (free, from the
 *   official store) records you speaking and reminds you to listen back.
 *   Needs 3: the microphone while recording, storage for recordings,
 *   notifications for reminders. Never needs 3: the contact list, precise
 *   location always, reading everything on the screen.
 *   Stage 2, five addresses. Disguises 3: gamehub-premium-free.net/installer
 *   (owner gamehub-premium-free.net), pixelplay.com.patch-desk.net/fix
 *   (owner patch-desk.net), unlock-giftbox.net/gamehub.com/premium (owner
 *   unlock-giftbox.net). Real 2: updates.pixelplay.com/tablet,
 *   downloads.gamehub.com/tablet.
 *   Stage 3, a forum post from a stranger an hour ago: GameHub premium
 *   unlocked, free forever, grab my installer below, switch off the
 *   protection for setup; the link is gamehub-premium-free.net/installer.
 *   Noah has downloaded it and not opened it. Steps: keep the protection on
 *   and don't open it; delete it; report the post with the forum's report
 *   button (then tell his mum); that evening a system update with a security
 *   fix goes on tonight, while he sleeps.
 *
 * WREN says the briefing, each stage's instruction and the closing line,
 * word for word as written here (scripts/wren-voice-scripts/mission14ext.mjs),
 * and every piece of answer feedback and each debrief question (voice.ts
 * builds those lines from this file; content.test.ts checks them against the
 * script). Spoken text follows scripts/lint-wren-voice-scripts.mjs: no quote
 * marks, no handles or symbols, no capitals for stress, short sentences, and
 * no spoken line opens on a name. */

import type { ExplorersExtension } from "./types";

export const CASE14_EXTENSION: ExplorersExtension = {
  caseNo: 14,
  caseId: "explorers-m14",
  title: "Unwrapped",
  minutes: 15,
  solidify: "Two apps' powers to read, five download addresses to check, and a free installer to stop at the gate. The same skills as the case, a step harder.",
  skills: [
    "A permission is a power: does it match what the app does?",
    "Trojans arrive dressed as what you want: read the owner, not the offer",
    "Updates are armour: a security fix goes on that night",
  ],

  briefing: {
    text: "Welcome back, Agent. You closed Trojan, but GHOSTWRITER is wrapping presents again, and Noah's new tablet is full of them. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",
    voice: "/audio/wren/m14-ext-briefing.mp3",
    plan: [
      "Read the powers: tap every power two apps never need.",
      "Where it comes from: read five download addresses. Real or a disguise, and why?",
      "The wrapped horse: help Noah with a free installer, one step at a time.",
    ],
  },

  stages: [
    /* --------------------------------------------- stage 1: read the powers */
    {
      kind: "spot",
      id: "powers",
      title: "Read the powers",
      minutes: 5,
      instruction:
        "Two apps want to move into Noah's new tablet. Read the powers each one asks for. Tap every power that app never needs to do its job.",
      voice: "/audio/wren/m14-ext-s1.mp3",
      docs: [
        {
          id: "sticker",
          app: "PERMISSIONS · STICKER MAKER",
          from: "free, from the official store",
          ask: "A sticker maker turns your photos into stickers. Tap every power it never needs.",
          tellLabel: "Never needs",
          fineLabel: "Needs it",
          lines: [
            { id: "photos", text: "Your photos: to turn them into stickers", why: "That's the whole job. A sticker maker needs your photos." },
            { id: "contacts", text: "Your contact list: every name and number", tell: true, why: "Stickers don't need your friends. That's a grab." },
            { id: "mic", text: "Microphone: always on, even when the app is closed", tell: true, why: "An always-on microphone in a sticker maker? That never adds up." },
            { id: "save", text: "Storage: to save the stickers you make", why: "Saving what you make is part of the job. That power fits." },
            { id: "messages", text: "Your messages: read them, and send them", tell: true, why: "Reading and sending messages has nothing to do with stickers. A worker with that power can speak as Noah." },
          ],
          done: "Three powers a sticker maker never needs: contacts, the microphone and messages. And it came from the official store. Even store apps can ask for too much, so read every power. Now the second app.",
        },
        {
          id: "voicenotes",
          app: "PERMISSIONS · VOICE NOTES",
          from: "free, from the official store",
          ask: "A voice notes app records you speaking, and reminds you to listen back. Tap every power it never needs.",
          tellLabel: "Never needs",
          fineLabel: "Needs it",
          lines: [
            { id: "record", text: "Microphone: while you are recording", why: "A voice notes app has to hear you. While you record, that power fits the job." },
            { id: "everyone", text: "Your contact list: all of it", tell: true, why: "A list of your friends doesn't help anyone record a note. It's a grab." },
            { id: "keep", text: "Storage: to keep your recordings", why: "Recordings need somewhere to live. That's part of the job." },
            { id: "where", text: "Precise location: always, even when closed", tell: true, why: "Notes don't need to know where Noah is. A power the app can't use is a warning." },
            { id: "remind", text: "Notifications: to remind you about a note", why: "Reminding you is something this app says it does. That power matches." },
            { id: "screen", text: "Reading everything on your screen", tell: true, why: "Your whole screen, every app and every message. No notes app needs that. It's the biggest power on the list." },
          ],
        },
      ],
      solved:
        "Three more powers it never needs: contacts, location and the whole screen. But the microphone was fine here. The question is always the same. Does this power match what the app does?",
    },

    /* --------------------------------------------- stage 2: where it comes from */
    {
      kind: "forensics",
      id: "downloads",
      title: "Where it comes from",
      minutes: 5,
      instruction:
        "Now the downloads. Every address here claims to come from a company Noah trusts. Is it really them, or a disguise? Then pick the reason why.",
      voice: "/audio/wren/m14-ext-s2.mp3",
      items: [
        {
          id: "premium",
          address: "gamehub-premium-free.net/installer",
          brand: "GameHub",
          brandDomain: "gamehub.com",
          real: false,
          owner: "gamehub-premium-free.net",
          reasons: [
            { text: "It ends in installer, so it's the official one", why: "After the slash is just a page name. Anyone can call a page installer." },
            { text: "Hyphens glue gamehub into a brand new name", correct: true, why: "Right. gamehub-premium-free.net is a new name, owned by a stranger. The free premium is the wrapping." },
            { text: "It has gamehub in it, so it's real", why: "Plenty of fakes have the brand's name in them. Where it sits is what counts." },
            { text: "Free premium proves it's a gift from GameHub", why: "Free premium is the wrapping. The address says who's really handing it over." },
          ],
        },
        {
          id: "update",
          address: "updates.pixelplay.com/tablet",
          brand: "PixelPlay",
          brandDomain: "pixelplay.com",
          real: true,
          owner: "pixelplay.com",
          reasons: [
            { text: "It says updates at the front, so it must be safe", why: "Anyone can put updates at the front. The owner is what counts." },
            { text: "Short addresses are never fakes", why: "Short fakes exist too. Read the owner, not the length." },
            { text: "Every real update arrives by email", why: "Real updates come through the tablet's own updater, or the company's own site. Read the owner." },
            { text: "Before the first slash, it's pixelplay.com", correct: true, why: "Right. Whatever sits in front, the owner is pixelplay.com. It really is PixelPlay." },
          ],
        },
        {
          id: "patch",
          address: "pixelplay.com.patch-desk.net/fix",
          brand: "PixelPlay",
          brandDomain: "pixelplay.com",
          real: false,
          owner: "patch-desk.net",
          reasons: [
            { text: "pixelplay.com is glued on the front", correct: true, why: "Right. The last two chunks before the first slash are patch-desk.net, a stranger. pixelplay.com is just a costume." },
            { text: "pixelplay.com is in it, so it must be real", why: "It's in it, but not at the end. The owner is the two chunks just before the slash." },
            { text: "The word fix gives it away", why: "What comes after the slash never decides anything. Look before it." },
            { text: "Real patches never come from any website", why: "They can, from the company's own site. This just isn't PixelPlay's site." },
          ],
        },
        {
          id: "unlock",
          address: "unlock-giftbox.net/gamehub.com/premium",
          brand: "GameHub",
          brandDomain: "gamehub.com",
          real: false,
          owner: "unlock-giftbox.net",
          reasons: [
            { text: "gamehub.com is in it, so GameHub owns it", why: "After the first slash, anyone can write anything. It's only a page name there." },
            { text: "gamehub is spelt wrong in it", why: "Every letter is right. The trick is where gamehub.com sits." },
            { text: "gamehub.com only comes after the slash", correct: true, why: "Right. The owner is unlock-giftbox.net, a stranger. gamehub.com is just a page name after the slash." },
            { text: "The word premium at the end makes it official", why: "Words at the end never decide the owner. Look before the first slash." },
          ],
        },
        {
          id: "downloads",
          address: "downloads.gamehub.com/tablet",
          brand: "GameHub",
          brandDomain: "gamehub.com",
          real: true,
          owner: "gamehub.com",
          reasons: [
            { text: "It says downloads, so it must be GameHub's", why: "Anyone can write downloads at the front. Read the owner." },
            { text: "Before the first slash, it's gamehub.com", correct: true, why: "Right. Whatever comes in front, the owner is gamehub.com. It really is GameHub." },
            { text: "It doesn't say free, so it's safe", why: "Traps don't always say free. The address says who owns it." },
            { text: "Every GameHub address starts with downloads", why: "They don't. The front can be anything. The owner is what counts." },
          ],
        },
      ],
      solved:
        "Five addresses read. Two really were PixelPlay and GameHub, and three were wrapping. Free premium, a patch, an unlock: the offer is the costume. The owner is the truth.",
    },

    /* --------------------------------------------- stage 3: the wrapped horse */
    {
      kind: "response",
      id: "horse",
      title: "The wrapped horse",
      minutes: 6,
      instruction:
        "Last stage, Agent. Noah has found a forum post offering a free installer, and he's already downloaded it. He's forwarded the post to you. Help him, one step at a time.",
      voice: "/audio/wren/m14-ext-s3.mp3",
      friend: "Noah",
      forwarded: {
        fromName: "Forum post",
        address: "posted by a stranger, an hour ago",
        body: "GameHub premium unlocked, free forever! Just grab my installer below. Your tablet will ask you to switch off its protection for setup. That's normal, it's totally safe!",
        link: "gamehub-premium-free.net/installer",
      },
      friendSays: "It's downloaded, but I haven't opened it yet. Everyone in the thread says thanks, it works. Should I switch off the protection like it says?",
      steps: [
        {
          id: "guard",
          prompt: "The installer wants the tablet's protection switched off. What's Noah's move?",
          options: [
            {
              text: "Switch it off for a minute, then back on",
              outcome: "The guard steps aside, and the installer runs with nobody watching.",
              why: "A minute is all it needs. No real app ever asks you to switch off your protection.",
            },
            {
              text: "Run it on his old tablet instead, just to see",
              outcome: "It runs. That old tablet still has his accounts on it.",
              why: "There's no safe peek. Running it is the attack, on any tablet.",
            },
            {
              text: "Keep the protection on, and don't open it",
              correct: true,
              outcome: "The installer stays shut, and the guard stays on duty.",
              why: "Right. Anything that needs the guard gone is telling you exactly what it is.",
            },
            {
              text: "Ask the poster if it's really safe",
              outcome: "The poster says yes, of course. The wrapping always says yes.",
              why: "Asking the person who wrapped it proves nothing.",
            },
          ],
          log: "Protection stays on. The installer stays shut.",
        },
        {
          id: "file",
          prompt: "The file is still sitting in his downloads. What now?",
          options: [
            {
              text: "Delete it from the tablet for good",
              correct: true,
              outcome: "It's gone. The horse never gets inside the walls.",
              why: "Right. A trap you delete can never be opened by accident.",
            },
            {
              text: "Keep it, unopened means harmless",
              outcome: "Harmless today. Then one bored Saturday, he opens it.",
              why: "A kept trap is still a trap. A bored Saturday is exactly what it was wrapped for.",
            },
            {
              text: "Rename it do not open, and keep it",
              outcome: "The name changes. What's inside doesn't.",
              why: "A label proves nothing, even one he wrote himself.",
            },
            {
              text: "Send it to a friend who knows about computers",
              outcome: "Now the horse is on two tablets instead of one.",
              why: "Passing a trap on puts it in someone else's hands.",
            },
          ],
          log: "Deleted the file.",
        },
        {
          id: "post",
          prompt: "The forum post is still up, and more people are downloading it. What does he do?",
          options: [
            {
              text: "Reply with the link, so people know which one to avoid",
              outcome: "His warning carries a live link, and some people tap it.",
              why: "Warn without the link. A warning should never deliver the trap.",
            },
            {
              text: "Leave it, it's not his problem",
              outcome: "More people download it tonight.",
              why: "One tap on report could have stopped that.",
            },
            {
              text: "Post a rude reply to the stranger",
              outcome: "The stranger ignores it, and the post stays up.",
              why: "Arguing doesn't take it down. Reporting can.",
            },
            {
              text: "Report the post with the forum's report button",
              correct: true,
              outcome: "The forum gets the report, and the post is checked. Then he tells his mum what happened.",
              why: "Right. The report puts it in front of the people who can take it down.",
            },
          ],
          log: "Reported the post, with no link passed on.",
        },
        {
          id: "update",
          prompt: "That evening his tablet says: System update ready. Includes a security fix. When does he install it?",
          options: [
            {
              text: "At the weekend",
              outcome: "Every day he waits, the hole stays open, and it's public.",
              why: "A security fix means the hole is already known. Armour can't wait for the weekend.",
            },
            {
              text: "Tonight, while he's asleep",
              correct: true,
              outcome: "The update goes on overnight. By morning, that public hole is plugged.",
              why: "Right. A fix goes on the night it arrives.",
            },
            {
              text: "Never, updates move his settings around",
              outcome: "A few things look different, but the hole just sits there.",
              why: "An update changes far less than an attacker would.",
            },
            {
              text: "Only if the forum says the update is safe",
              outcome: "The forum is where the trap came from.",
              why: "Updates come from the tablet's own updater. That's the one to trust.",
            },
          ],
          log: "Security update: tonight.",
        },
      ],
      solved:
        "Horse stopped at the gate. Protection on, file deleted, the post reported with no live link, and tonight's update plugs the hole. A pretty label proves nothing, Agent.",
    },
  ],

  /* Shown in this order, never shuffled. The right one sits first, fourth,
   * third, second and fourth; content.test.ts keeps it varied. */
  reflection: [
    {
      q: "The voice notes app could have the microphone, but the sticker maker couldn't. Why?",
      skill: "Powers match the job",
      options: [
        { text: "Only one of them needs it to do its job", correct: true, reason: "Right. A power is fine when it matches what the app does. Otherwise, it's a grab." },
        { text: "Voice notes apps are always made by bigger companies", reason: "Who made it doesn't matter. What it does matters." },
        { text: "The sticker maker came from a different store", reason: "They both came from the official store. Even store apps can ask for too much." },
        { text: "Microphones are only risky in free apps", reason: "Both were free. Free or not, the question is what the app does." },
      ],
    },
    {
      q: "Why does no real app ask you to switch off your protection?",
      skill: "No real app kills the guard",
      options: [
        { text: "Protection makes every install far too slow", reason: "Speed isn't it. A real app has nothing for the guard to catch." },
        { text: "Real apps are too small for protection to see", reason: "Protection sees everything. That's why fakes want it gone." },
        { text: "Only old tablets have it", reason: "New tablets have it too. Noah's new one did." },
        { text: "The guard would catch a fake one", correct: true, reason: "Right. Only something with a stranger inside needs the guard gone." },
      ],
    },
    {
      q: "The file was never opened. Why delete it instead of keeping it?",
      skill: "No safe peek",
      options: [
        { text: "Unopened files slowly spread on their own", reason: "It can't do anything while it's shut. The risk is someone opening it later." },
        { text: "It takes up too much space", reason: "Space isn't the problem. A loaded trap is." },
        { text: "A kept trap can be opened later", correct: true, reason: "Right. A bored day, one tap, and the horse is in. Deleted traps can't be opened." },
        { text: "Deleting it reports the stranger as well", reason: "Deleting only removes it. Reporting is a separate step, and he did both." },
      ],
    },
    {
      q: "Why did the security update go on that night, not at the weekend?",
      skill: "Updates are armour",
      options: [
        { text: "Updates only ever work while you sleep", reason: "They work any time. Overnight is just when the tablet isn't busy." },
        { text: "The hole it fixes is already public", correct: true, reason: "Right. Once a fix is out, attackers know the hole. Every day you skip it, you're on their list." },
        { text: "Weekend updates take twice as long", reason: "It's the waiting that matters, not how long it takes." },
        { text: "The forum told him to update quickly", reason: "The forum had nothing to do with it. The tablet's own updater sent it." },
      ],
    },
    {
      q: "Where is the safest place for Noah to get his next app?",
      skill: "The official store",
      options: [
        { text: "A forum post where everyone says thank you", reason: "Thank-yous can be written by anyone, even the stranger himself." },
        { text: "Any website that has the game's name in it", reason: "A brand name proves nothing on its own. Read the owner, every time." },
        { text: "A link a friend forwards him", reason: "Friends forward traps too, without knowing. The link still has to be checked." },
        { text: "The official store, which checks its apps", correct: true, reason: "Right. Stores scan their shelves. Random links don't. And he still reads the powers." },
      ],
    },
  ],

  debrief: {
    proved: [
      "You read two apps' powers and found the six they never needed, and one scary-sounding power that fitted the job.",
      "You read five download addresses and caught all three disguises.",
      "You helped Noah stop the wrapped horse at the gate: protection on, file deleted, post reported, update on.",
    ],
    text: "Horse stopped at the gate, Agent. You read the powers, checked every address, and helped Noah keep the wrapping shut. GHOSTWRITER writes a lovely label, but you read underneath. Extension done.",
    voice: "/audio/wren/m14-ext-debrief.mp3",
  },
};
