/* Case 001 Extension: The Copycat (Cyber Explorers, ages 10-13).
 *
 * Optional, about 15 minutes, offered once Case 001 (Phishing) is closed.
 * Someone has copied PHANTOM HOOK's playbook and sends a calmer, cleverer
 * wave; the agent works it alone. Entirely new evidence, a step harder than
 * the case, and ONLY the case's own skills:
 *   - the feeling is the clue (fear, greed, rush), but it is a cue to check,
 *     not the answer: some real messages feel urgent, some fakes feel calm;
 *   - find the real owner of an address: the two chunks just before the
 *     first single slash. Every address here ends in a one-part ending
 *     (.com, .net), because the taught rule gives the wrong owner for
 *     two-part endings such as .co.uk, and the owner has not ruled on
 *     changing it. Keep it that way: content.test.ts checks;
 *   - what to do about a scam message: don't tap, go to the real app,
 *     report it, and the rescue steps if someone has already tapped.
 * Everything is pretend. Nobody is asked for a real password or real
 * details. The learner never writes a scam message.
 *
 * WREN says the briefing, each stage's instruction and the closing line,
 * word for word as written here (scripts/wren-voice-scripts/mission01ext.mjs,
 * checked by scripts/check-wren-screen-sync.mjs 01ext). */

import type { ExplorersExtension } from "./types";

/* The four "why" reasons a disguise can have, in the same words on every
 * fake address, so the learner is choosing between tricks, not wordings. */
const SWAPPED = "Two letters are swapped, so the owner is a look-alike name";
const GLUED = "The real name is glued on the front of a stranger's address";
const JOINED = "Extra words are joined on with hyphens to make a new name";
const AFTER = "The real name only appears after the first slash";

export const CASE01_EXTENSION: ExplorersExtension = {
  caseNo: 1,
  caseId: "explorers-m01",
  title: "The Copycat",
  minutes: 15,
  solidify: "Harder messages, sneakier addresses and a friend who has already tapped. The same skills as the case, a step harder.",
  skills: [
    "The feeling is the clue: fear, greed and rush",
    "Find the real owner of an address",
    "What to do about a scam message: don't tap, report it",
  ],

  briefing: {
    text: "Welcome back, Agent. You closed the Phishing case, but someone has copied PHANTOM HOOK's playbook. This copycat is calmer, and cleverer. Their fakes don't always shout, and some real messages do. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",
    voice: "/audio/wren/m01-ext-briefing.mp3",
    plan: [
      "The mixed inbox: file each message by how it feels and who really sent it.",
      "Address forensics: real or a disguise, and the reason why.",
      "The response: help a friend who has already tapped, in the right order.",
    ],
  },

  stages: [
    /* --------------------------------------------- stage 1: the mixed inbox */
    {
      kind: "inbox",
      id: "inbox",
      title: "The mixed inbox",
      minutes: 4,
      instruction:
        "Here's the copycat's trick. Some real messages feel scary, and some fakes feel calm. So the feeling alone won't settle it. Open each message, notice the feeling, then check the address. File it in the box that fits both.",
      voice: "/audio/wren/m01-ext-s1.mp3",
      app: "MAIL",
      owner: "MAYA'S PHONE",
      messages: [
        {
          id: "signin",
          fromName: "PixelPlay Security",
          address: "security@pixelplay.com",
          subject: "New sign-in to your account",
          body: "We noticed a new sign-in to your PixelPlay account from a laptop. If this was you, there's nothing to do. If it wasn't, open the PixelPlay app yourself and change your password there.",
          feeling: "fear",
          real: true,
          feelingNote: "It pushes fear: someone else might be in your account. That's a strong feeling, so it feels urgent.",
          addressNote: "The last two chunks are pixelplay.com, the real owner. It's real, and it tells you to open the app yourself, with no link to tap.",
        },
        {
          id: "summary",
          fromName: "PixelPlay Team",
          address: "hello@pixelplay.account-notice.com",
          subject: "Your monthly play summary",
          body: "Hi! Your play summary for this month is ready. Have a look whenever it suits you. Just sign in here to see your stats.",
          feeling: "calm",
          real: false,
          feelingNote: "Nothing here scares you, tempts you or rushes you. It's calm on purpose, so you relax.",
          addressNote: "The last two chunks are account-notice.com, a stranger. pixelplay is only a room in the middle. Calm, but fake.",
        },
        {
          id: "gems",
          fromName: "PixelPlay Prizes",
          address: "prizes@pixelplay-gems.com",
          subject: "You've won 5,000 gems",
          body: "Congratulations! You've won 5,000 free gems. Claim them in the next 30 minutes, or they go to another player.",
          feeling: "greed",
          real: false,
          feelingNote: "It pushes greed, with a big free prize, and rush, with a 30-minute clock.",
          addressNote: "The owner is pixelplay-gems.com, a name a stranger made up. The real one is simply pixelplay.com.",
        },
        {
          id: "receipt",
          fromName: "StreamNow",
          address: "receipts@streamnow.com",
          subject: "Your monthly receipt",
          body: "Thanks for watching with StreamNow. Your receipt for this month is in your account. You don't need to do anything.",
          feeling: "calm",
          real: true,
          feelingNote: "No clock, no threat and no prize. It's a calm message.",
          addressNote: "The last two chunks are streamnow.com, the real owner. Calm, and real.",
        },
        {
          id: "giftcard",
          fromName: "GameHub",
          address: "alerts@mail.gamehub.com",
          subject: "Your gift card was just used",
          body: "Your GameHub gift card was used just now to buy 800 coins. If that wasn't you, open the GameHub app and go to Help.",
          feeling: "fear",
          real: true,
          feelingNote: "It pushes fear: someone may have spent your gift card. That jolt is your signal to slow down and check.",
          addressNote: "The last two chunks are gamehub.com, and mail is just a room inside the real site. It's real, and it sends you to the app, not to a link.",
        },
        {
          id: "details",
          fromName: "StreamNow Help",
          address: "help@streamnow.com.member-update.net",
          subject: "A quick update to your details",
          body: "We're tidying up our member list. When you have a moment, please confirm your email and password using the link below. Thank you!",
          feeling: "calm",
          real: false,
          feelingNote: "It's polite and calm, with no clock at all. The copycat wants you relaxed.",
          addressNote: "The last two chunks are member-update.net, a stranger. streamnow.com is glued on the front to fool you. Calm, but fake.",
        },
      ],
      solved:
        "Inbox sorted. Two real messages felt scary, and two fakes felt calm. The feeling told you to slow down. The address told you who really sent it.",
    },

    /* --------------------------------------------- stage 2: address forensics */
    {
      kind: "forensics",
      id: "forensics",
      title: "Address forensics",
      minutes: 4,
      instruction:
        "Now for the sneaky addresses. For each one, decide if it's really the brand, then pick the reason why. Use the rule. Find the first single slash, and read the two chunks just before it.",
      voice: "/audio/wren/m01-ext-s2.mp3",
      items: [
        {
          id: "swapped",
          address: "pixelpaly.com/login",
          brand: "PixelPlay",
          brandDomain: "pixelplay.com",
          real: false,
          owner: "pixelpaly.com",
          verdictNote: "Read it slowly. The two chunks before the slash are pixelpaly.com, and that isn't pixelplay.com.",
          reasons: [
            { text: SWAPPED, correct: true, why: "Yes. It says p, a, l, y, not p, l, a, y. A stranger owns the look-alike pixelpaly.com." },
            { text: GLUED, why: "Nothing is glued on here. The owner itself, pixelpaly.com, is spelt wrong." },
            { text: JOINED, why: "There are no hyphens in this one. Look closely at the spelling." },
            { text: AFTER, why: "After the slash is just login. The trick is in the spelling before it." },
          ],
        },
        {
          id: "glued",
          address: "login.pixelplay.com.verify.net/account",
          brand: "PixelPlay",
          brandDomain: "pixelplay.com",
          real: false,
          owner: "verify.net",
          verdictNote: "The two chunks before the first slash are verify.net. pixelplay.com sits in front, where anyone can type it.",
          reasons: [
            { text: SWAPPED, why: "pixelplay is spelt right here. The trick is where it sits." },
            { text: GLUED, correct: true, why: "Yes. pixelplay.com is glued on the front. The owner is verify.net, a stranger." },
            { text: JOINED, why: "There are no hyphens in this one. Look at what comes just before the slash." },
            { text: AFTER, why: "After the slash is just account. The brand is at the front, not after the slash." },
          ],
        },
        {
          id: "joined",
          address: "pixelplay-account-help.com/reset",
          brand: "PixelPlay",
          brandDomain: "pixelplay.com",
          real: false,
          owner: "pixelplay-account-help.com",
          verdictNote: "The two chunks before the slash are pixelplay-account-help.com. That whole thing is one new name, not pixelplay.com.",
          reasons: [
            { text: SWAPPED, why: "Every letter of pixelplay is right. Look at what's joined on after it." },
            { text: GLUED, why: "Nothing sits in front of the owner here. The owner is the whole hyphenated name." },
            { text: JOINED, correct: true, why: "Yes. Hyphens join pixelplay to extra words, which makes a brand new name. A stranger owns it." },
            { text: AFTER, why: "After the slash is just reset. The trick is the hyphens before it." },
          ],
        },
        {
          id: "after",
          address: "safelogin.net/gamehub.com/verify",
          brand: "GameHub",
          brandDomain: "gamehub.com",
          real: false,
          owner: "safelogin.net",
          verdictNote: "The first single slash comes straight after safelogin.net, so that's the owner. gamehub.com only appears after the slash.",
          reasons: [
            { text: SWAPPED, why: "gamehub is spelt right. The trick is that it comes after the slash." },
            { text: GLUED, why: "The brand isn't in front of the owner here. It's after the slash." },
            { text: JOINED, why: "There are no hyphens in this one. Look at where gamehub.com sits." },
            { text: AFTER, correct: true, why: "Yes. gamehub.com only appears after the first slash, where anyone can put anything. The owner is safelogin.net." },
          ],
        },
        {
          id: "scarypath",
          address: "help.accounts.pixelplay.com/urgent-verify-now",
          brand: "PixelPlay",
          brandDomain: "pixelplay.com",
          real: true,
          owner: "pixelplay.com",
          verdictNote: "Find the first single slash. The two chunks before it are pixelplay.com. The pushy words after the slash don't change the owner.",
          reasons: [
            { text: "The two chunks before the first slash are pixelplay.com", correct: true, why: "Yes. That's the owner, whatever the words around it say." },
            { text: "It has the word pixelplay in it somewhere", why: "So do plenty of fakes. What matters is where pixelplay sits: right before the first slash." },
            { text: "It starts with help, so it must be the help desk", why: "Anyone can put help at the front. The front is only decoration." },
            { text: "The words after the slash sound official", why: "After the slash, anything goes. Here the words even sound pushy. Only the owner counts." },
          ],
        },
        {
          id: "pathlookalike",
          address: "gamehub.com/login.gamehub-verify.net",
          brand: "GameHub",
          brandDomain: "gamehub.com",
          real: true,
          owner: "gamehub.com",
          verdictNote: "The first single slash comes straight after gamehub.com. Everything after it, even a bit that looks like an address, is just a page inside the real site.",
          reasons: [
            { text: "The two chunks before the first slash are gamehub.com", correct: true, why: "Yes. The owner is gamehub.com. The bit that looks like an address comes after the slash, so it's only a page name." },
            { text: "It has the word gamehub in it twice", why: "Counting the brand name proves nothing, because fakes repeat it too. Only the owner counts." },
            { text: "It looks like two addresses, so one must be real", why: "Looks don't decide it. The rule does: the two chunks before the first slash are gamehub.com." },
            { text: "The words after the slash say verify", why: "Words after the slash never decide the owner, good or bad." },
          ],
        },
      ],
      solved:
        "Six addresses, six owners found. Swapped letters, a glued-on name, joined-up words and a brand after the slash: the rule caught every one.",
    },

    /* --------------------------------------------- stage 3: the response */
    {
      kind: "response",
      id: "response",
      title: "The response",
      minutes: 4,
      instruction:
        "Last stage, Agent. Your friend Leo has forwarded you the copycat's message, and he has already tapped it. Help him put things right. The order matters, so think about what comes first.",
      voice: "/audio/wren/m01-ext-s3.mp3",
      friend: "Leo",
      forwarded: {
        fromName: "PixelPlay Support",
        address: "support@pixelplay.account-restore.net",
        body: "Your PixelPlay account has been paused. Sign in within 1 hour to keep your items.",
        link: "pixelplay.account-restore.net/login",
      },
      friendSays: "Is this real? I tapped it and typed my PixelPlay password in before I thought about it.",
      steps: [
        {
          id: "first",
          prompt: "Leo's password is now in the copycat's hands. What should Leo do first?",
          options: [
            {
              text: "Change his PixelPlay password in the real app, now",
              correct: true,
              outcome: "Leo opens the PixelPlay app himself and changes his password. The one the copycat stole stops working.",
              why: "Right. The stolen password works until it's changed, so locking the door comes first.",
            },
            {
              text: "Report the message first, then change the password",
              outcome: "While Leo is reporting it, the copycat signs in with his old password and starts looking around.",
              why: "Reporting matters, but not first. The stolen password still works, so change it before anything else.",
            },
            {
              text: "Tap the link again to check whether it was real",
              outcome: "The same fake page opens and asks for his password again. Now the copycat knows he's an easy catch.",
              why: "Never go back to the fake page. Go to the real app yourself.",
            },
            {
              text: "Wait and see if anything strange happens",
              outcome: "That evening Leo can't sign in. The copycat has changed his password and his email address.",
              why: "Waiting gives the copycat time. Speed is everything here.",
            },
          ],
          log: "Leo changed his PixelPlay password in the real app.",
        },
        {
          id: "lock",
          prompt: "Leo has a new password. What makes his account even harder to break into?",
          options: [
            {
              text: "Turn on two-step verification in the real app",
              correct: true,
              outcome: "Now a password on its own isn't enough. The copycat would need Leo's phone too.",
              why: "Yes. Two-step is a second lock, so a stolen password alone can't get in.",
            },
            {
              text: "Change it back to his old password, it's easier to remember",
              outcome: "The copycat still has the old password, so the door is open again.",
              why: "The old password is the stolen one. Never go back to it.",
            },
            {
              text: "Sign in through the copycat's link to check it worked",
              outcome: "He types his brand new password into the fake page. Now the copycat has that one too.",
              why: "The link in the message is the trap. Only use the real app.",
            },
            {
              text: "Clear his browser history so there's no trace",
              outcome: "His history is gone, but the copycat's copy of his password isn't.",
              why: "Clearing history hides nothing from the copycat. A second lock does.",
            },
          ],
          log: "Leo turned on two-step verification.",
        },
        {
          id: "reused",
          prompt: "Leo says he uses the same password for GameHub. What now?",
          options: [
            {
              text: "Change his GameHub password too, to a different one",
              correct: true,
              outcome: "Leo changes it on GameHub and picks one he has never used anywhere else.",
              why: "Right. A reused password lets the copycat try it everywhere. Each account needs its own.",
            },
            {
              text: "Leave GameHub alone, the message was only about PixelPlay",
              outcome: "The copycat tries Leo's old password on GameHub. It works.",
              why: "Scammers try a stolen password everywhere. Change it anywhere you used it.",
            },
            {
              text: "Use his new PixelPlay password for GameHub as well",
              outcome: "Now one password opens both accounts again. One more slip, and both are gone.",
              why: "Sharing one password means one leak opens everything. Use a different one.",
            },
            {
              text: "Delete his GameHub account, just to be safe",
              outcome: "He loses everything on GameHub, and he didn't need to.",
              why: "There's no need to lose the account. Changing the password locks the copycat out.",
            },
          ],
          log: "Leo changed his GameHub password to a new, different one.",
        },
        {
          id: "report",
          prompt: "Both accounts are locked down. What about the copycat's message?",
          options: [
            {
              text: "Report it in the app, then delete it",
              correct: true,
              outcome: "The message is reported, so it can be taken down before it catches the next person.",
              why: "Yes. Reporting protects everyone after you. Deleting comes after.",
            },
            {
              text: "Forward it to the group chat to warn people",
              outcome: "Two friends tap the link before they read Leo's warning.",
              why: "Forwarding spreads the live bait. Warn people in your own words, and report the message.",
            },
            {
              text: "Delete it straight away and forget it",
              outcome: "It's gone from your phone, but it's still out there, catching other people.",
              why: "Deleting only cleans your inbox. Reporting gets it taken down.",
            },
            {
              text: "Reply and tell the copycat it's fake",
              outcome: "The copycat now knows someone reads this inbox, so more fakes arrive.",
              why: "Never reply. A reply tells them someone is reading.",
            },
          ],
          log: "You reported the copycat's message, then deleted it.",
        },
        {
          id: "tell",
          prompt: "Leo feels silly and asks you not to tell anyone. What do you say?",
          options: [
            {
              text: "Tell a trusted adult. It's fixable, so don't hide it",
              correct: true,
              outcome: "Leo tells his mum. She helps him check his other accounts, and he feels much better.",
              why: "Right. The copycat is the one to blame. A trusted adult helps you check that everything is safe.",
            },
            {
              text: "Keep it secret, so nobody gets cross with you",
              outcome: "Leo says nothing. A week later, an old account he forgot about gets broken into.",
              why: "Keeping it secret only helps the copycat. Telling someone you trust gets you help.",
            },
            {
              text: "It's your own fault for tapping it, be more careful",
              outcome: "Leo feels worse, and the next time something goes wrong, he hides it.",
              why: "Blame makes people hide their slips. The copycat is to blame, not Leo.",
            },
            {
              text: "Start a new account and forget about the old one",
              outcome: "Leo's old account, with all his things, is left for the copycat.",
              why: "There's no need to start again. The account is safe now, and a trusted adult can help check.",
            },
          ],
          log: "Leo told a trusted adult, and they checked everything together.",
        },
      ],
      solved:
        "Leo's safe. Change it, lock it, fix the reused password, report it, and tell a trusted adult. In that order, the copycat gets nothing.",
    },
  ],

  reflection: [
    {
      q: "A message makes you feel a sudden jolt of worry. What should that feeling make you do?",
      skill: "The feeling is the clue",
      options: [
        { text: "Slow down and check it before you do anything", correct: true, reason: "Right. The feeling is your signal to stop and check. On its own, it doesn't prove real or fake." },
        { text: "Decide straight away that it must be a fake", reason: "Not quite. Real messages, like a new sign-in alert, can feel worrying too. The address settles it." },
        { text: "Act quickly, in case the warning turns out true", reason: "That's exactly what a scammer wants. Slow down first." },
        { text: "Tap the link to find out what it's about", reason: "Tapping is how the trap springs. Use the feeling as your cue to check." },
      ],
    },
    {
      q: "A message is calm and friendly, with no countdown at all. What does that tell you?",
      skill: "The feeling is the clue",
      options: [
        { text: "Not enough on its own, so check the address", correct: true, reason: "Right. The copycat's fakes were calm on purpose. Only the address tells you who sent it." },
        { text: "It's safe, because scam messages always shout", reason: "The copycat proved they don't. A calm fake is built to make you relax." },
        { text: "It's fake, because real messages feel urgent", reason: "Plenty of real messages are calm, like a receipt. Calm doesn't mean fake." },
        { text: "It's safe as long as it uses your name", reason: "Names are easy to get hold of. Check who owns the address." },
      ],
    },
    {
      q: "Which of these addresses is really owned by GameHub?",
      skill: "Find the real owner",
      options: [
        { text: "gamehub.com.prizes-now.net/claim", reason: "The two chunks before the slash are prizes-now.net. gamehub.com is glued on the front." },
        { text: "gamehub-prizes.com/claim", reason: "Hyphens make a new name. gamehub-prizes.com isn't gamehub.com." },
        { text: "prizesnow.net/gamehub.com/claim", reason: "gamehub.com is only after the first slash. The owner is prizesnow.net." },
        { text: "prizes.gamehub.com/claim", correct: true, reason: "Right. The two chunks before the first slash are gamehub.com, and prizes is just a room inside." },
      ],
    },
    {
      q: "Why isn't this address owned by PixelPlay?",
      skill: "Find the real owner",
      evidence: "pixelplay-login-help.com/start",
      options: [
        { text: "Hyphens join on extra words to make a new name", correct: true, reason: "Right. The owner is the whole name, pixelplay-login-help.com, and a stranger owns it." },
        { text: "Because the word start comes after the slash", reason: "What comes after the slash never decides the owner." },
        { text: "Because it doesn't begin with www at the front", reason: "Real addresses don't need www. Read the two chunks before the first slash." },
        { text: "It is owned by PixelPlay, the name is right there", reason: "The name is there, but joined to other words. The owner is pixelplay-login-help.com, not pixelplay.com." },
      ],
    },
    {
      q: "Why did Leo change his password before reporting the message?",
      skill: "What to do about a scam message",
      options: [
        { text: "The stolen password works until it's changed", correct: true, reason: "Right. Lock the door first, then report the message so it can't catch anyone else." },
        { text: "Reporting doesn't really matter, so it can wait", reason: "Reporting matters a lot, because it protects the next person. It just comes after the account is locked." },
        { text: "The copycat gets told the moment you report them", reason: "They don't. The order is about stopping the stolen password working, fast." },
        { text: "Changing the password deletes the copycat's message", reason: "It doesn't. It locks the copycat out, and the message still needs reporting." },
      ],
    },
  ],

  debrief: {
    proved: [
      "A feeling is a clue to check, not the answer. Real messages can feel scary, and fakes can feel calm.",
      "You found the real owner of addresses built to fool you: swapped letters, a glued-on name, joined-up words and a brand after the slash.",
      "You helped a friend in the right order: change the password, add two-step, fix the reused password, report it and tell a trusted adult.",
    ],
    text: "That's the copycat stopped, Agent. You proved a feeling is a clue to check, not the answer. You read addresses built to fool you. And you helped a friend fix things in the right order. Extension done.",
    voice: "/audio/wren/m01-ext-debrief.mp3",
  },
};
