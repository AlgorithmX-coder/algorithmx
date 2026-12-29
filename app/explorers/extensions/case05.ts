/* Case 005 Extension: Storm Surge (Cyber Explorers, ages 9-13).
 *
 * Optional, about 16 minutes, offered once Case 005 (Signal Storm) is
 * closed. PHANTOM HOOK sends a surge after his storm, and some hooks in it
 * know Nadia's name. Entirely new evidence, a step harder than the case, and
 * ONLY the skills of this case and the ones before it:
 *   - the costume change: one scam on every channel, the same fingerprints
 *     (a clock, a verify site, a login ask);
 *   - read the address, not the name tag (and Case 001's rule: the two chunks
 *     just before the first slash);
 *   - the QR costume: a square hides where it goes, so read its preview;
 *   - spray against spear: a message written for you outranks a blast;
 *   - work the queue: danger first, loud is not dangerous;
 *   - PHANTOM HOOK's play: a bought file turns spray into a spear (and
 *     Case 004: the file is built from public crumbs, so starve the nest);
 *   - the two-check habit: pause, does the address match the name, open the
 *     real app yourself, then tell an adult you trust.
 * Everything is pretend. No real brands: GameHub, PixelPlay, StreamBox and
 * myschool.com are the course's own. Nobody is asked for real details.
 *
 * FACT TABLE (every stage, hint and debrief line is written from this):
 *   Nadia, Year 8, plays netball (a goal on Saturday). Her teacher: Mr Okoro.
 *   Netball teacher in the school app: Ms Reyes. Friend: Jess, from netball.
 *   Her school's real site: myschool.com. GameHub's: gamehub.com.
 *   StreamBox's: streambox.com.
 *   Stage 1, nine messages in ten minutes: spears 2 (the trip form email
 *   from School Trips Office at trips@myschool-trips.net, by 6 tonight, link
 *   myschool-trips.net/sign-in; the club photos text, link
 *   club-pics-login.net/nadia); spray 3 (the canteen QR poster, a sign-in at
 *   canteen-balance-verify.net/scan; GameHub Support at gamehub-verify.net,
 *   12 hours; the parcel fee, 24 hours, parcel-fee-verify.net/pay); noise 4
 *   (the skin party DM, Ms Reyes in the school app, 3 new followers, Jess).
 *   Stage 2, five addresses: help.gamehub.com/account (real);
 *   gamehub.login-fixdesk.net/verify (name pasted in front);
 *   pay.myschool.com/canteen (real, a QR preview);
 *   myschool-canteen-topup.net/pay (hyphens, a QR preview);
 *   renew-billing.net/streambox.com/account (the name after the slash).
 *   Stage 3, the trip form email again: pause; the name tag says School
 *   Trips Office but the address is myschool-trips.net; the real school app
 *   shows her form is done; she tells her mum, who helps her report it; the
 *   details came from a file built from her public crumbs, so she scrubs them.
 *
 * WREN says the briefing, each stage's instruction and the closing line,
 * word for word as written here (scripts/wren-voice-scripts/mission05ext.mjs),
 * and every piece of answer feedback and each debrief question (voice.ts
 * builds those lines from this file; content.test.ts checks them against the
 * script). Spoken text follows scripts/lint-wren-voice-scripts.mjs: no quote
 * marks, no handles or symbols, no capitals for stress, short sentences. */

import type { ExplorersExtension } from "./types";

export const CASE05_EXTENSION: ExplorersExtension = {
  caseNo: 5,
  caseId: "explorers-m05",
  title: "Storm Surge",
  minutes: 16,
  solidify: "A nine-message queue, name tags to peel back and a friend with a spear in her inbox. The same skills as the case, a step harder.",
  skills: [
    "Spray, spear and noise: work the queue by danger",
    "Read the address, not the name tag, and preview the square",
    "The two-check habit, and the file behind the spear",
  ],

  briefing: {
    text: "Welcome back, Agent. You closed Signal Storm, but PHANTOM HOOK has sent a surge. A new flood is hitting Nadia's phone, and some hooks in it know her name. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",
    voice: "/audio/wren/m05-ext-briefing.mp3",
    plan: [
      "Work the queue: sort Nadia's flood into spear, spray and noise.",
      "Peel back the name tag: read each address and QR preview, then say why.",
      "Run the drill: help Nadia with the trip form spear at the top of her queue.",
    ],
  },

  stages: [
    /* --------------------------------------------- stage 1: work the queue */
    {
      kind: "sort",
      id: "queue",
      title: "Work the queue",
      minutes: 5,
      instruction:
        "Here's Nadia's queue from the last ten minutes. Sort each message by danger, not by noise. Is it a spear written for her, spray sent to everyone, or just noise?",
      voice: "/audio/wren/m05-ext-s1.mp3",
      noun: "messages",
      bins: [
        { id: "spear", label: "Spear: top of the queue", hint: "written for her alone" },
        { id: "spray", label: "Spray: handle it now", hint: "sent to everyone, after a login or money" },
        { id: "noise", label: "Noise: log it, move on", hint: "asks for nothing real" },
      ],
      items: [
        {
          id: "trip",
          meta: "EMAIL · School Trips Office · trips@myschool-trips.net",
          text: "Hi Nadia, Mr Okoro says your Year 8 trip form is still missing. Sign in before 6 tonight, or your place goes to someone else.",
          link: "myschool-trips.net/sign-in",
          bin: "spear",
          why: "It knows her name, her year and her teacher, and it wants her login by 6. Someone did homework on her. Spear, top of the queue.",
          hint: "Look again. Was this sent to everyone, or written for one person?",
        },
        {
          id: "canteen",
          meta: "QR POSTER · by the canteen",
          text: "Scan to keep your canteen balance! Sign in before it resets tonight.",
          link: "canteen-balance-verify.net/scan",
          bin: "spray",
          why: "A clock, a verify site and a sign-in ask, on a poster for the whole school. That's spray. Handle it now.",
          hint: "Look again. Who is a poster written for, and what does this one want?",
        },
        {
          id: "skins",
          meta: "DM · @gamehub_party_101",
          text: "MEGA FREE SKIN PARTY!!! everyone wins!!! tell your friends!!!",
          bin: "noise",
          why: "Loud and silly, and it asks for nothing real. Log it and move on. Loud isn't the same as dangerous.",
          hint: "Look again. Shouting isn't danger. Does it ask her for anything real?",
        },
        {
          id: "netball",
          meta: "SCHOOL APP · Ms Reyes",
          text: "Netball practice moves to Thursday this week. Same time, same place.",
          bin: "noise",
          why: "An ordinary message in the real school app. It asks for nothing. Read it, log it and move on.",
          hint: "Look again. Is there a clock, a strange link or an ask in it at all?",
        },
        {
          id: "flagged",
          meta: "EMAIL · GameHub Support · support@gamehub-verify.net",
          text: "Your account has been flagged. Log in within 12 hours to keep it.",
          link: "gamehub-verify.net/login",
          bin: "spray",
          why: "A borrowed name, a clock and a login ask, sent to every player. Spray. Handle it now.",
          hint: "Look again. Who was it written for, and what does it want from her?",
        },
        {
          id: "photos",
          meta: "TEXT · unknown number",
          text: "Nadia, what a goal on Saturday! Your netball club photos are ready. Log in to see them.",
          link: "club-pics-login.net/nadia",
          bin: "spear",
          why: "Her name, her match and her club, then a login ask. It was written for her alone. Spear, top of the queue.",
          hint: "Look again. Could this have gone to anyone, or only to her?",
        },
        {
          id: "followers",
          meta: "NOTIFICATION · PixelPlay",
          text: "You have 3 new followers.",
          bin: "noise",
          why: "Ordinary app noise. There's nothing to do here.",
          hint: "Look again. Does it ask her for anything?",
        },
        {
          id: "parcel",
          meta: "TEXT · unknown number",
          text: "Your parcel is waiting. Pay a small fee within 24 hours or it goes back.",
          link: "parcel-fee-verify.net/pay",
          bin: "spray",
          why: "A clock, a fee and a strange link, sent to anyone with a phone. Spray. Handle it now.",
          hint: "Look again. It doesn't know her name, but what is it asking for?",
        },
        {
          id: "jess",
          meta: "CHAT · Jess, from netball",
          text: "did you see the match last night?",
          bin: "noise",
          why: "A real friend, having a real chat. Not a threat at all.",
          hint: "Look again. Who sent it, and does it ask for anything?",
        },
      ],
      solved:
        "Nine messages, three piles. Two spears knew who Nadia was, three spray costumes wanted a login or money, and four were just noise. Danger first, never volume.",
    },

    /* --------------------------------------------- stage 2: peel back the name tag */
    {
      kind: "forensics",
      id: "tags",
      title: "Peel back the name tag",
      minutes: 5,
      instruction:
        "Now peel back the name tags. Each address claims to be someone Nadia trusts. The canteen ones are what a QR code previews when she scans it. Is it really them, or a disguise? Then pick the reason why.",
      voice: "/audio/wren/m05-ext-s2.mp3",
      items: [
        {
          id: "help",
          address: "help.gamehub.com/account",
          brand: "GameHub",
          brandDomain: "gamehub.com",
          real: true,
          owner: "gamehub.com",
          reasons: [
            { text: "It claims to be GameHub, so it must be GameHub", why: "Anyone can claim any name. The address is what settles it." },
            { text: "The two chunks before the first slash are gamehub.com", correct: true, why: "Right. Whatever sits in front, the owner is gamehub.com. It really is GameHub." },
            { text: "It starts with help, so it must be their help desk", why: "Anyone can put help at the front. The front is only decoration." },
            { text: "It's short, and fake addresses are always long", why: "Some fakes are short too. Read the owner, not the length." },
          ],
        },
        {
          id: "pasted",
          address: "gamehub.login-fixdesk.net/verify",
          brand: "GameHub",
          brandDomain: "gamehub.com",
          real: false,
          owner: "login-fixdesk.net",
          reasons: [
            { text: "gamehub is spelt wrong in it", why: "Every letter of gamehub is right. Look at what comes after it, before the slash." },
            { text: "The word verify after the slash gives it away", why: "Words after the slash never decide the owner. Look before it." },
            { text: "gamehub is only pasted in front of the real owner", correct: true, why: "Right. The two chunks before the first slash are login-fixdesk.net. GameHub's name is just a costume on the front." },
            { text: "It has gamehub in it, so it can't be a fake", why: "Plenty of fakes have the brand's name in them. Where it sits is what counts." },
          ],
        },
        {
          id: "wall",
          address: "pay.myschool.com/canteen",
          brand: "the school canteen",
          brandDomain: "myschool.com",
          real: true,
          owner: "myschool.com",
          reasons: [
            { text: "A QR code at school is always safe", why: "A sticker can go over any code, even at school. Only the preview tells you where it goes." },
            { text: "It has the word canteen after the slash", why: "Words after the slash prove nothing. The owner before it does." },
            { text: "It's short, so nobody could fake it", why: "Short addresses can be fakes too. Read the owner." },
            { text: "The two chunks before the first slash are myschool.com", correct: true, why: "Right. The preview shows the school's own website. This square really goes to the canteen." },
          ],
        },
        {
          id: "sticker",
          address: "myschool-canteen-topup.net/pay",
          brand: "the school canteen",
          brandDomain: "myschool.com",
          real: false,
          owner: "myschool-canteen-topup.net",
          reasons: [
            { text: "Hyphens join myschool to new words, making a new name", correct: true, why: "Right. myschool-canteen-topup.net is a brand new name, owned by a stranger. It could be a sticker stuck over the real square." },
            { text: "The word pay after the slash is the trick", why: "After the slash is just a page name. The trick is the hyphens before it." },
            { text: "myschool is spelt wrong in it", why: "myschool is spelt right. Look at what's joined on to it." },
            { text: "Real school sites never let you pay for anything", why: "The real school site does take payments. This just isn't the real school site." },
          ],
        },
        {
          id: "after",
          address: "renew-billing.net/streambox.com/account",
          brand: "StreamBox",
          brandDomain: "streambox.com",
          real: false,
          owner: "renew-billing.net",
          reasons: [
            { text: "streambox.com is in it, so StreamBox owns it", why: "Anyone can put a brand's name after the slash. It's only a page name there." },
            { text: "streambox is spelt wrong in it", why: "Every letter is right. The trick is where streambox.com sits." },
            { text: "The word account at the end gives it away", why: "Words at the end never decide the owner. Look before the first slash." },
            { text: "streambox.com only comes after the first slash", correct: true, why: "Right. After the slash, anyone can write anything. The owner is renew-billing.net, a stranger." },
          ],
        },
      ],
      solved:
        "Five name tags peeled back. Two were really who they said. Three were costumes: a name pasted in front, hyphens making a new name, and a real name after the slash.",
    },

    /* --------------------------------------------- stage 3: run the drill */
    {
      kind: "response",
      id: "drill",
      title: "Run the drill",
      minutes: 5,
      instruction:
        "Last stage, Agent. Nadia has forwarded you the spear from the top of her queue, and she's about to sign in. Help her run the drill, one step at a time.",
      voice: "/audio/wren/m05-ext-s3.mp3",
      friend: "Nadia",
      forwarded: {
        fromName: "School Trips Office",
        address: "trips@myschool-trips.net",
        body: "Hi Nadia, Mr Okoro says your Year 8 trip form is still missing. Sign in before 6 tonight, or your place goes to someone else.",
        link: "myschool-trips.net/sign-in",
      },
      friendSays: "It knows my name, my year and my teacher, so it must be real, right? It's nearly 5. Should I just sign in?",
      steps: [
        {
          id: "pause",
          prompt: "Nadia's about to tap the link. What's the first move?",
          options: [
            {
              text: "Pause, and don't tap anything yet",
              correct: true,
              outcome: "Nadia puts her phone down for a moment. The clock keeps ticking, and nothing bad happens.",
              why: "Right. The deadline is there to rush her. The pause is what beats it.",
            },
            {
              text: "Tap it quickly, before 6 comes",
              outcome: "The link opens a sign-in page that looks just like the school's. She's one tap from handing over her login.",
              why: "Rushing is exactly what he wants. Pause first.",
            },
            {
              text: "Reply and ask if it's really the school",
              outcome: "A reply comes straight back. Yes, of course, sign in now. It's him.",
              why: "Replying talks straight to the sender, and he'll happily say yes.",
            },
            {
              text: "Forward it to her friends to ask them",
              outcome: "Two of her friends tap the link to have a look.",
              why: "Forwarding spreads the hook. Pause, and check it herself.",
            },
          ],
          log: "Nadia paused. Nothing tapped.",
        },
        {
          id: "address",
          prompt: "Now for the first check. What should she look at?",
          options: [
            {
              text: "Whether it knows her name and her teacher",
              outcome: "It does, so she nearly trusts it. But knowing her makes it a spear, not proof.",
              why: "Personal details can be bought. Check the address against the name instead.",
            },
            {
              text: "Whether the school logo looks right",
              outcome: "The logo is perfect, copied from the school's own website.",
              why: "Logos are copy and paste. A logo proves nothing.",
            },
            {
              text: "Whether the address matches the name tag",
              correct: true,
              outcome: "The tag says School Trips Office, but the address is myschool-trips.net, not myschool.com. It's a costume.",
              why: "Right. Anyone can type a name tag. The address is the fingerprint.",
            },
            {
              text: "Whether it has any spelling mistakes",
              outcome: "It's spelt perfectly, so she nearly decides it must be real.",
              why: "Good spelling proves nothing. Read the address.",
            },
          ],
          log: "The address didn't match the name tag.",
        },
        {
          id: "app",
          prompt: "Second check. How can she find out if her trip form really is missing?",
          options: [
            {
              text: "Tap the link, just to have a look",
              outcome: "His link opens his page, not the school's. Checking with it is the trap.",
              why: "Never check a message using its own link. It only goes to his page.",
            },
            {
              text: "Reply and ask them to prove it",
              outcome: "He sends a friendly reply, and a second link.",
              why: "He'll say anything. Check it somewhere he can't reach.",
            },
            {
              text: "Search for the sign-in page and tap the top result",
              outcome: "The top result is an advert for another look-alike page.",
              why: "Search results can be costumes too. Open the real app herself.",
            },
            {
              text: "Open the real school app herself and look",
              correct: true,
              outcome: "Nadia opens the school app on her own phone. Her trip form is there, signed and done.",
              why: "Right. If something were really missing, it would show in her real account.",
            },
          ],
          log: "The real school app showed her form was done.",
        },
        {
          id: "adult",
          prompt: "Her form is fine, but she's shaken that the message knew so much. What now?",
          options: [
            {
              text: "Keep quiet, in case she gets into trouble",
              outcome: "She keeps it to herself, and worries about it all evening.",
              why: "She's never in trouble for asking. A trusted adult would much rather she checks.",
            },
            {
              text: "Tell an adult she trusts, at home or at school",
              correct: true,
              outcome: "Nadia shows her mum, who helps her report the message and let the school know.",
              why: "Right. A second pair of eyes catches what panic misses.",
            },
            {
              text: "Sign in anyway, just in case",
              outcome: "Her login goes straight to PHANTOM HOOK.",
              why: "Just in case is how he wins. The real app already showed her form was done.",
            },
            {
              text: "Ignore it and hope it stops",
              outcome: "Another message arrives the next day, knowing even more.",
              why: "Hoping isn't a plan. Say something to someone she trusts.",
            },
          ],
          log: "She told her mum, who helped her report it.",
        },
        {
          id: "file",
          prompt: "How did the message know her name, her year and her teacher?",
          options: [
            {
              text: "Someone bought a file built from her public crumbs",
              correct: true,
              outcome: "Nadia checks her own posts the way PACKRAT would, and scrubs every where and when. Any new file on her will be stale.",
              why: "Right. A file built from her crumbs turns spray into a spear. Starve the nest, and the spear goes blunt.",
            },
            {
              text: "It was just a lucky guess, three times over",
              outcome: "She shrugs it off, and leaves every crumb where it is.",
              why: "Three right details is no guess. Someone did homework on her.",
            },
            {
              text: "The school's website lists every pupil's details",
              outcome: "She blames the school, and her own posts stay public.",
              why: "The school didn't share them. Her own public crumbs did, stacked into a file and sold.",
            },
            {
              text: "Her phone shares her details with anyone who texts",
              outcome: "She turns her phone off and on again. Nothing changes.",
              why: "Phones don't hand out details to strangers. Her own public posts did.",
            },
          ],
          log: "She's scrubbing the crumbs the file was built from.",
        },
      ],
      solved:
        "Nadia's safe. She paused, checked the address against the name, checked the real app, told an adult and starved the file behind the spear. Two checks and a grown-up beat the whole surge.",
    },
  ],

  /* Shown in this order, never shuffled. The right one sits third, first,
   * fourth, second and third; content.test.ts keeps it varied. */
  reflection: [
    {
      q: "The parcel text could reach anyone with a phone. Why did the trip form email still go above it in the queue?",
      skill: "Spray against spear",
      options: [
        { text: "The parcel text didn't have a link in it", reason: "It did have a link. The difference is who each message was written for." },
        { text: "Emails always go above texts in a queue", reason: "The channel doesn't set the order. Danger does." },
        { text: "Someone did homework on Nadia to write it", correct: true, reason: "Right. Spray is cheap guessing. A spear costs effort, which means someone decided she was worth aiming at." },
        { text: "It arrived first, so it gets handled first", reason: "Arrival order doesn't matter. Danger sets the queue." },
      ],
    },
    {
      q: "The free skin party was the loudest message in the queue. Why did it go in the noise pile?",
      skill: "Work the queue",
      options: [
        { text: "It shouted, but asked for nothing real", correct: true, reason: "Right. Loud isn't the same as dangerous. With no login or money to hand over, it's noise." },
        { text: "Messages with lots of capitals are always safe", reason: "Capitals don't make anything safe. What it asks for decides the pile." },
        { text: "It came by DM, and DMs are never a threat", reason: "DMs can carry real hooks too. This one just asked for nothing real." },
        { text: "Nadia doesn't play that game, so it didn't matter", reason: "The game doesn't decide it. What the message wants from her does." },
      ],
    },
    {
      q: "This address had streambox.com in it, but you still called it a disguise. Why?",
      skill: "Read the address, not the name",
      evidence: "renew-billing.net/streambox.com/account",
      options: [
        { text: "The word account at the end of it is the trick", reason: "Words at the end never decide it. The owner sits before the first slash." },
        { text: "The streambox part of it is spelt wrong", reason: "Every letter is right. Where it sits is the trick." },
        { text: "StreamBox never sends anybody messages", reason: "Real brands do send messages. This address just isn't theirs." },
        { text: "streambox.com only came after the first slash", correct: true, reason: "Right. After the slash, anyone can write anything. The owner was renew-billing.net, a stranger." },
      ],
    },
    {
      q: "Every QR code looks much the same, whoever made it. Why read what one previews before you use it?",
      skill: "The QR costume",
      options: [
        { text: "Previews make the code scan a lot faster", reason: "Speed isn't the point. The preview shows where the square really goes." },
        { text: "A square hides where it really takes you", correct: true, reason: "Right. You can't read a square. The preview is the only way to see the owner before you go." },
        { text: "Real codes always preview a short address", reason: "Short addresses can be fakes too. Read the owner, not the length." },
        { text: "Scanning it twice proves the code is safe", reason: "Scanning again shows the same place. Reading the owner is what tells you." },
      ],
    },
    {
      q: "Nadia checked the real school app instead of tapping the link. Why was that the safer check?",
      skill: "The two-check habit",
      options: [
        { text: "The app loads faster than the link does", reason: "Speed doesn't matter. Where it goes does." },
        { text: "The link would have worked fine for checking", reason: "His link only ever opens his page. Checking with it is the trap." },
        { text: "His link could only ever open his own page", correct: true, reason: "Right. If something is really wrong, it shows in her real account. He can't reach that." },
        { text: "Scammers can never copy what an app looks like", reason: "Looks can be copied. What matters is that she opened the real one herself." },
      ],
    },
  ],

  debrief: {
    proved: [
      "You worked a nine-message queue by danger: two spears to the top, three spray costumes handled, and four bits of noise logged.",
      "You read five addresses, QR previews included, and found the real owner under every name.",
      "You ran the drill with Nadia: pause, check the address, check the real app, tell an adult, and starve the file behind the spear.",
    ],
    text: "That's the surge over, Agent. You worked the queue by danger, read every address under its name tag, and ran the drill with Nadia. PHANTOM HOOK's storm is just noise now. Extension done.",
    voice: "/audio/wren/m05-ext-debrief.mp3",
  },
};
