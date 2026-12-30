/* Case 002 Extension: The Golden Ticket (Cyber Explorers, ages 9-13).
 *
 * Optional, about 18 minutes, offered once Case 002 (Too Good To Be True) is
 * closed. SIREN is back with a quieter, wider giveaway: a "Golden Ticket"
 * for PixelPlay's tenth birthday, run from a look-alike account. Entirely
 * new evidence, a step harder than the case, and ONLY the case's own skills:
 *   - too good to be true: the impossible prize, the impossible scale, being
 *     "specially chosen", the clock, and the fee to claim ('free' has a price);
 *   - the fake giveaway: the name is a costume, the account behind it tells
 *     the truth (verified, followers, how old it is);
 *   - follow the funnel: one scam in many costumes, linked by reused details
 *     (the same address, the same prize, the same clock);
 *   - guard the form: which boxes no prize ever needs;
 *   - SIREN's play, and if you got reeled in: stop paying, change the
 *     password in the real app, a trusted adult for the card (and the bank) and
 *     the address,
 *     report it, warn friends in plain words with no link.
 * Everything is pretend. No real brands: PixelPlay, GameHub and StreamNow
 * are the course's own. Nobody is asked for a real password or real details.
 *
 * FACT TABLE (every stage, hint and debrief line is written from this):
 *   SIREN (she) runs "the Golden Ticket". Her address: goldenticket-draw.net
 *   (claim form at /claim, a per-child page /sam, a second fee at /release).
 *   Her fingerprints: that address, a Golden Ticket, closes at midnight.
 *   Her post: PixelPlay turns ten; you've been specially chosen; each ticket
 *   is a free console plus a year of every PixelPlay game; a thousand tickets
 *   today, one for every fan who claims; closes at midnight; free, but a
 *   small delivery fee for the console. Six giveaways (the last is the address
 *   itself), two ordinary lines.
 *   Her claim form: first name, favourite PixelPlay game, favourite colour
 *   (harmless); username and password, card number, home address (never).
 *   Her account: @PixelPlay_Tickets_Official, made 2 days ago, not verified.
 *   The real PixelPlay: @PixelPlay, verified, 3.1 million followers; posts
 *   that it turns ten next month, nothing to claim, nothing to pay.
 *   Real and unrelated: a StreamNow receipt; GameHub's verified small sale.
 *   The funnel: 5 cards (her DM, a school chat, a corridor poster, her claim
 *   form, a "50 left" text); not hers: 3 cards.
 *   Sam: claimed last night; typed his PixelPlay password and his home
 *   address; used his bank card for the delivery fee; is now asked for a second fee at /release. Sam
 *   tells his dad about both, and they call the bank. SIREN still has the
 *   address, so they watch for strange letters and messages.
 *
 * WREN says the briefing, each stage's instruction and the closing line,
 * word for word as written here (scripts/wren-voice-scripts/mission02ext.mjs),
 * and every piece of answer feedback and each debrief question (voice.ts
 * builds those lines from this file; content.test.ts checks them against the
 * script). Spoken text follows scripts/lint-wren-voice-scripts.mjs: no quote
 * marks, no handles or symbols, no capitals for stress, short sentences. */

import type { ExplorersExtension } from "./types";

export const CASE02_EXTENSION: ExplorersExtension = {
  caseNo: 2,
  caseId: "explorers-m02",
  title: "The Golden Ticket",
  minutes: 18,
  solidify: "Quieter bait, a funnel to follow and a friend who has already filled in the form. The same skills as the case, a step harder.",
  skills: [
    "Too good to be true, and what free really costs",
    "Unmask the account, and follow the funnel",
    "Guard the form, and bounce back if you're reeled in",
  ],

  briefing: {
    text: "Welcome back, Agent. You closed the Too Good To Be True case, but SIREN is back with new bait. It's called the Golden Ticket, and it's quieter than last time, with a much wider net. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",
    voice: "/audio/wren/m02-ext-briefing.mp3",
    plan: [
      "Pick the bait apart: tap every giveaway in SIREN's post, then in her claim form.",
      "Follow the funnel: sort each card by SIREN's fingerprints.",
      "Reel a friend back in: help Sam, who has already filled in the form.",
    ],
  },

  stages: [
    /* --------------------------------------------- stage 1: pick the bait apart */
    {
      kind: "spot",
      id: "bait",
      title: "Pick the bait apart",
      minutes: 5,
      instruction:
        "SIREN's new post is going round the school chat. Read it line by line, and tap every line that's bait. Then do the same with her claim form. Some lines are just a normal part of a post, so leave those alone.",
      voice: "/audio/wren/m02-ext-s1.mp3",
      docs: [
        {
          id: "post",
          app: "GROUP CHAT · YEAR 7",
          from: "shared from PixelPlay Tickets",
          ask: "Tap every line that's bait.",
          tellLabel: "Bait",
          fineLabel: "Normal",
          lines: [
            { id: "birthday", text: "PixelPlay turns ten this year, and we're celebrating with our fans!", why: "That's just a friendly opening. A birthday on its own isn't too good to be true." },
            { id: "chosen", text: "You've been specially chosen for a Golden Ticket.", tell: true, why: "You never entered anything, and everyone got the same line. Being told you're the special one is flattery, and flattery is bait." },
            { id: "prize", text: "Each ticket is a free new games console, plus a whole year of every PixelPlay game.", tell: true, why: "A brand-new console and a year of games, for nothing? Nobody hands out a prize that big for free. The bigger the promise, the bigger the trap." },
            { id: "scale", text: "A thousand tickets are going out today, one for every fan who claims.", tell: true, why: "A thousand free consoles in one day isn't a giveaway. It's a net, wide enough to catch everyone." },
            { id: "clock", text: "Tickets close at midnight tonight.", tell: true, why: "A deadline is there so you don't stop and think. A real giveaway gives you time to check." },
            { id: "fee", text: "The tickets are free. You only pay a small delivery fee for the console.", tell: true, why: "A real prize never asks you to pay first. Free with a fee isn't free. That little fee is the whole point." },
            { id: "signoff", text: "Good luck, and happy gaming!", why: "That's just a friendly sign-off. It's a normal part of any post." },
            { id: "web", text: "goldenticket-draw.net/claim", link: true, tell: true, why: "That address isn't PixelPlay's. A real PixelPlay giveaway would be on PixelPlay's own page, not on a site you've never heard of." },
          ],
          done: "That's the bait. Being chosen, a giant prize, a thousand winners, a midnight clock, a fee to claim and an address that isn't PixelPlay's. Now for her claim form.",
        },
        {
          id: "form",
          app: "CLAIM YOUR GOLDEN TICKET",
          from: "goldenticket-draw.net/claim",
          ask: "Tap every box you'd never hand over for a prize.",
          tellLabel: "Black it out",
          fineLabel: "Harmless",
          lines: [
            { id: "name", text: "Your first name", why: "A first name on its own is pretty harmless. It's fine to leave." },
            { id: "game", text: "Your favourite PixelPlay game", why: "Harmless. It's only there to make the form feel friendly and normal." },
            { id: "password", text: "Your PixelPlay username and password, to add your free games", tell: true, why: "Never. No prize needs your password. It's the key to your whole account, and it's what SIREN is really after." },
            { id: "card", text: "Your card number, for the delivery fee", tell: true, why: "No free prize needs your card. Your card number is money. Black it out." },
            { id: "address", text: "Your home address, so we can post your console", tell: true, why: "Your home address tells a stranger exactly where you live. Never hand it over for a prize." },
            { id: "colour", text: "Your favourite colour, for your ticket", why: "Silly and harmless. It just makes the form look like fun." },
          ],
        },
      ],
      solved:
        "Bait spotted, and the net disarmed. A first name, a favourite game and a colour are harmless. A password, a card number and a home address? No prize is worth those.",
    },

    /* --------------------------------------------- stage 2: follow the funnel */
    {
      kind: "sort",
      id: "funnel",
      title: "Follow the funnel",
      minutes: 5,
      instruction:
        "SIREN never sends just one message. Here's what's going round school today. Sort each card. Does it carry SIREN's fingerprints, or is it nothing to do with her? Look for the same address, the same prize and the same clock.",
      voice: "/audio/wren/m02-ext-s2.mp3",
      context: {
        title: "SIREN's fingerprints, from her post",
        lines: ["The address: goldenticket-draw.net", "The prize: a Golden Ticket", "The clock: closes at midnight"],
      },
      noun: "cards",
      bins: [
        { id: "funnel", label: "SIREN's funnel", hint: "her fingerprints are on it" },
        { id: "clear", label: "Nothing to do with her", hint: "none of her fingerprints" },
      ],
      items: [
        {
          id: "dm",
          meta: "DM · @PixelPlay_Tickets_Official · made 2 days ago, not verified",
          text: "hi! you're one of our chosen fans. your Golden Ticket is waiting for you, but only until midnight.",
          link: "goldenticket-draw.net/sam",
          bin: "funnel",
          why: "Same prize, same midnight clock, same address. And the account behind the name is two days old and not verified. That's SIREN in a new costume.",
          hint: "Look again. Check the card for her address, her prize or her clock, and check who is behind the name.",
        },
        {
          id: "chat",
          meta: "SCHOOL CHAT · unknown number",
          text: "anyone else get a golden ticket?? closes at midnight, be quick",
          bin: "funnel",
          why: "No address this time, but the same prize and the same midnight clock. One scam, in another costume.",
          hint: "Look again. Even without an address, are any of her fingerprints on it?",
        },
        {
          id: "real",
          meta: "POST · @PixelPlay · verified, 3.1 million followers",
          text: "PixelPlay turns ten next month! Party news is coming soon, right here on our own page. Nothing to claim, nothing to pay.",
          bin: "clear",
          why: "This is the real, verified PixelPlay page, posting for everyone. It asks for nothing, and none of SIREN's fingerprints are on it. She just borrowed the birthday.",
          hint: "Look again. Talking about the birthday isn't a fingerprint. Is her address, her prize or her clock on it?",
        },
        {
          id: "poster",
          meta: "POSTER · in the corridor",
          text: "Golden Ticket draw. Visit goldenticket-draw.net before midnight to claim yours.",
          bin: "funnel",
          why: "Her address, her prize and her midnight clock, on paper this time. A poster is just one more costume.",
          hint: "Look again. Compare it with her fingerprints, one by one.",
        },
        {
          id: "receipt",
          meta: "EMAIL · receipts@streamnow.com",
          text: "Your StreamNow receipt for this month is ready in your account.",
          bin: "clear",
          why: "A calm receipt from the real StreamNow. There's no prize, no clock and no strange address. Nothing to do with SIREN.",
          hint: "Look again. Is there a prize, a clock or her address anywhere on it?",
        },
        {
          id: "sale",
          meta: "POST · @GameHub · verified",
          text: "Our summer sale starts on Friday: 10 percent off selected games, in the GameHub app.",
          bin: "clear",
          why: "A small, slightly boring deal from GameHub's own verified page. Real deals look like this, and none of SIREN's fingerprints are on it.",
          hint: "Look again. A small deal on a brand's own page isn't a fingerprint. Is anything of hers on it?",
        },
        {
          id: "form",
          meta: "WEBSITE · goldenticket-draw.net/claim",
          text: "Claim form: username, password, card number and home address.",
          bin: "funnel",
          why: "That's her own claim form, the net at the end of the funnel. Every message points here.",
          hint: "Look again. Whose address is this page on?",
        },
        {
          id: "squeeze",
          meta: "TEXT · unknown number",
          text: "Only 50 Golden Tickets left! 950 fans have already claimed theirs.",
          bin: "funnel",
          why: "The same prize, and the squeeze. Telling you nearly everyone has claimed is the clock pushing harder.",
          hint: "Look again. There's no address here, but which prize is it talking about?",
        },
      ],
      solved:
        "Five cards in the funnel, and three with nothing to do with it. The real PixelPlay page and a small real deal had none of her fingerprints. Match the fingerprints, and every costume falls off.",
    },

    /* --------------------------------------------- stage 3: reel Sam back in */
    {
      kind: "response",
      id: "rescue",
      title: "Reel Sam back in",
      minutes: 5,
      instruction:
        "Last stage, Agent. Your friend Sam claimed a Golden Ticket last night, and now he's worried. Help him put things right, one step at a time.",
      voice: "/audio/wren/m02-ext-s3.mp3",
      friend: "Sam",
      forwarded: {
        fromName: "PixelPlay Tickets",
        address: "@PixelPlay_Tickets_Official",
        body: "Your Golden Ticket is confirmed! Pay one more small fee to release your console today.",
        link: "goldenticket-draw.net/release",
      },
      friendSays: "I filled in the claim form last night. I typed my PixelPlay password and my home address, and used my bank card for the delivery fee. Now it wants another fee. Should I pay it?",
      steps: [
        {
          id: "fee",
          prompt: "Sam asks if he should pay the second fee. What do you tell him?",
          options: [
            {
              text: "Pay it, so the first fee isn't wasted",
              outcome: "Sam pays again. No console comes, and a third fee appears the next day.",
              why: "There is no console. Every fee just feeds the scam.",
            },
            {
              text: "Stop. Don't pay anything else",
              correct: true,
              outcome: "Sam closes the page and pays nothing more. SIREN's second fee goes nowhere.",
              why: "Right. There was never a console, so the first move is to stop handing over more.",
            },
            {
              text: "Message the account and ask for the console first",
              outcome: "SIREN replies with a friendly excuse and a new page to pay on. Now she knows Sam is listening.",
              why: "Never reply. A reply only tells SIREN that someone is listening.",
            },
            {
              text: "Pay half the fee, just to see what happens",
              outcome: "Half a fee still reaches SIREN, and she asks for the rest.",
              why: "Any payment feeds the scam. Stop paying altogether.",
            },
          ],
          log: "Sam stopped paying. No second fee.",
        },
        {
          id: "password",
          prompt: "Sam typed his PixelPlay password into the claim form. What now?",
          options: [
            {
              text: "Change it in the real PixelPlay app, now",
              correct: true,
              outcome: "Sam opens the PixelPlay app himself and sets a brand-new password. The one SIREN copied stops working.",
              why: "Yes. The stolen password works until it's changed, so change it in the real app now.",
            },
            {
              text: "Wait and see if anything strange happens",
              outcome: "That night, SIREN signs in as Sam and changes the email address on his account.",
              why: "Waiting gives SIREN time to use it. Change it now.",
            },
            {
              text: "Change it through the link in SIREN's message",
              outcome: "The link opens SIREN's page again, and Sam types his new password straight into it.",
              why: "The link is the trap. Only change it in the real app.",
            },
            {
              text: "Change it, then set the old one back later",
              outcome: "SIREN already has the old password, so the door opens again.",
              why: "SIREN knows the old one. Sam needs a brand-new password, and to keep it.",
            },
          ],
          log: "Sam changed his PixelPlay password in the real app.",
        },
        {
          id: "card",
          prompt: "Sam gave the form his card number and his home address. What should he do about that?",
          options: [
            {
              text: "Nothing, because it was only a small delivery fee",
              outcome: "A week later, more payments appear on his card.",
              why: "Small now, but SIREN has his card number and his address. An adult and the bank need to know.",
            },
            {
              text: "Use a different card next time",
              outcome: "SIREN still has the first card number, and keeps using it.",
              why: "A new card next time doesn't protect the one SIREN already has.",
            },
            {
              text: "Tell a trusted adult about both straight away",
              correct: true,
              outcome: "Sam tells his dad about both. Together they call the bank, which stops the card and watches for any more payments.",
              why: "Right. The bank can stop a card, but nobody can take an address back. So Sam and his dad watch for strange post or messages that use it.",
            },
            {
              text: "Message SIREN and ask her to send the money back",
              outcome: "SIREN asks for Sam's card number again, so she can send a refund.",
              why: "SIREN never gives money back. She only asks for more.",
            },
          ],
          log: "Sam told his dad about the card and the address, and they called the bank.",
        },
        {
          id: "report",
          prompt: "The password is changed, the card is stopped, and Sam's dad knows about the address. What about SIREN's post and the fake account?",
          options: [
            {
              text: "Delete the messages and forget about it",
              outcome: "They're gone from Sam's phone, but still out there, catching other people.",
              why: "Deleting only hides it. Reporting gets it taken down.",
            },
            {
              text: "Message the account and tell SIREN it's fake",
              outcome: "SIREN blocks Sam and opens a new account the same day.",
              why: "Never reply. Reporting shuts it down, and a message doesn't.",
            },
            {
              text: "Follow the account to keep an eye on it",
              outcome: "Sam's follow makes the fake account look more popular, so more people trust it.",
              why: "Following only helps it look real. Report it instead.",
            },
            {
              text: "Report both the post and the fake account",
              correct: true,
              outcome: "The post and the fake account are reported, so they can be taken down before they reel in the next person.",
              why: "Yes. Reporting protects everyone after you.",
            },
          ],
          log: "Sam reported the post and the fake account.",
        },
        {
          id: "warn",
          prompt: "Sam feels silly and doesn't want anyone to know. How can he help his friends?",
          options: [
            {
              text: "Forward SIREN's post to the group so they can see it",
              outcome: "Two friends tap the link before they read Sam's warning.",
              why: "Forwarding spreads the live bait. Warn them in your own words instead.",
            },
            {
              text: "Warn them in his own plain words, with no link",
              correct: true,
              outcome: "Sam tells the group it's a scam, with no link. Nobody else claims a ticket, and his friends thank him.",
              why: "Right. A clear warning protects them. And it isn't his fault, because SIREN built it to catch people.",
            },
            {
              text: "Say nothing, it's too embarrassing",
              outcome: "Three more friends claim a Golden Ticket that week.",
              why: "Silence lets his friends get caught too. It isn't his fault, so he can speak up.",
            },
            {
              text: "Wait until someone else gets caught, then say something",
              outcome: "By the time Sam speaks up, his friend Ava has used her card too.",
              why: "Warning people early is the whole point. Do it now.",
            },
          ],
          log: "Sam warned his friends in his own words, with no link.",
        },
      ],
      solved:
        "Sam's back in control. He stopped paying, changed his password, got his dad onto the bank, reported the scam and warned his friends. SIREN still has his address, so he and his dad will watch for strange letters and messages. Getting caught isn't the end.",
    },
  ],

  /* Shown in this order, never shuffled. The right one sits third, first,
   * fourth, second and third; content.test.ts keeps it varied. */
  reflection: [
    {
      q: "SIREN's post promised a free console to every fan who claims. Why is that a warning sign, even before you check who sent it?",
      skill: "Too good to be true",
      options: [
        { text: "Consoles are too big to post, so it can't be real", reason: "Consoles get posted all the time. The warning is the size of the promise." },
        { text: "Real companies never give anything away at all", reason: "Real ones do, but small and public, like a little off a game. The warning is a giant prize for everyone." },
        { text: "The bigger the free promise, the bigger the trap", correct: true, reason: "Right. Nobody gives a console to everyone for nothing. The prize was never real. It was the bait." },
        { text: "It's only a warning sign if the post is badly spelt", reason: "SIREN's post was spelt perfectly. The promise itself is the alarm." },
      ],
    },
    {
      q: "The Golden Ticket was free, but it wanted a small delivery fee. What was that fee really for?",
      skill: "What free really costs",
      options: [
        { text: "To get Sam's card number, then ask for more", correct: true, reason: "Right. A real prize never asks you to pay first. The fee was the point, and then came a second one." },
        { text: "To cover the cost of posting the console", reason: "There was never a console to post. The fee was how SIREN made her money." },
        { text: "To prove that Sam was old enough to win", reason: "A fee doesn't prove anyone's age. It only takes money." },
        { text: "To make sure only real fans claimed a ticket", reason: "Everybody was told they were chosen. The fee was the catch, not a check." },
      ],
    },
    {
      q: "Why did the corridor poster belong in SIREN's funnel, even though it looked nothing like her DM?",
      skill: "Follow the funnel",
      options: [
        { text: "Posters about prizes are always scams", reason: "Plenty of posters are real. It was the matching details that gave it away." },
        { text: "It was in capital letters, like a scam", reason: "Capitals prove nothing either way. Look for the details SIREN reuses." },
        { text: "It was at school, so it was about the same thing", reason: "Lots of messages turn up at school. Only the matching details link them." },
        { text: "It had her address, prize and midnight clock", correct: true, reason: "Right. Those are her fingerprints. One scam can wear many costumes." },
      ],
    },
    {
      q: "Two accounts both used the PixelPlay name. Why trust the verified one with millions of followers, and not the one made two days ago?",
      skill: "Unmask the account",
      options: [
        { text: "The new one says official, so it's more likely to be real", reason: "Anyone can type official into a name. A real brand doesn't need to." },
        { text: "Anyone can copy a name, but not a real verified page", correct: true, reason: "Right. The name is a costume. The account behind it, brand-new or verified, tells you who is really talking." },
        { text: "The real one posted first, so the other is copying it", reason: "Who posted first doesn't settle it. The account behind the name does." },
        { text: "The new one messaged Sam himself, so it knows him", reason: "It sent everyone the same thing. A real giveaway is public, on the brand's own page." },
      ],
    },
    {
      q: "The claim form asked for a first name and a password. Why black out the password, but leave the first name?",
      skill: "Guard the form",
      options: [
        { text: "The password box was further down the form", reason: "Where a box sits doesn't matter. What it gives away does." },
        { text: "First names are secret, but passwords aren't", reason: "It's the other way round. A first name on its own is harmless. A password is a key." },
        { text: "A password is the key to the whole account", correct: true, reason: "Right. No prize ever needs your password. That box was what SIREN was really after." },
        { text: "The prize needs the password to add the games", reason: "That's the excuse SIREN wrote on her form. A real prize never needs your password." },
      ],
    },
  ],

  debrief: {
    proved: [
      "You picked SIREN's bait apart, line by line, and blacked out every box no prize should ever need.",
      "You followed her funnel by its fingerprints, and kept the real PixelPlay page and a small real deal out of it.",
      "You helped Sam bounce back: stop paying, change the password, tell an adult about the card and the address, report it and warn friends with no link.",
    ],
    text: "That's the Golden Ticket torn up, Agent. You saw through the bait, followed SIREN's funnel by its fingerprints, and helped a friend bounce back. Extension done.",
    voice: "/audio/wren/m02-ext-debrief.mp3",
  },
};
