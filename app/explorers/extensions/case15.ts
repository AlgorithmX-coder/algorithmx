/* Case 015 Extension: Frame Job (Cyber Explorers, ages 10-13).
 *
 * Optional, about 15 minutes, offered once Case 015 (Spoofing) is closed.
 * MIMIC has built a new hall of mirrors, and Hannah keeps getting sent into
 * it. Entirely new evidence, a step harder than the case, and ONLY the
 * skills of this case and the ones before it:
 *   - a page's look proves nothing: mirrors copy the real page pixel for
 *     pixel, so the clues live in the address, the arrival and the ask;
 *   - the frame (the address bar) is the browser's and can't be drawn on;
 *     the page can draw anything, padlock badges and "100% secure" included;
 *   - read the address right to left: the owner is the two chunks before
 *     the first single slash (Case 001);
 *   - the vault's autofill only fills on the exact site it saved, so its
 *     silence is a siren; arrive by typing or your own bookmark; the master
 *     passphrase only ever goes into the vault itself (Case 011); a shared
 *     computer never remembers a password (Case 013).
 * Everything is pretend. PixelPlay, GameHub and SnugVault are the course's
 * own; Hannah and every other address here are made up.
 *
 * FACT TABLE (every stage, hint and debrief line is written from this):
 *   Hannah plays GameHub and PixelPlay. Her SnugVault keeps her logins for
 *   gamehub.com and pixelplay.com. She has her own bookmarks for both. She
 *   opens SnugVault from its own app, never from a link.
 *   Stage 1, doc 1, a PixelPlay mirror she was sent. Clues 3: the address
 *   bar reads pixelplay.com-signin.net/login (owner com-signin.net); she got
 *   there by a link in a message from an account she didn't know; it wants
 *   her password before it shows her anything. Just pixels 3: the logo, the
 *   fonts and buttons, the footer. Doc 2, the real GameHub login. Proofs 3:
 *   the address bar reads accounts.gamehub.com/login; she typed gamehub.com
 *   herself; her SnugVault offered to fill her GameHub login. Proves
 *   nothing 3: a green padlock badge with "100% secure" in the page's
 *   banner, the perfect look, a "trusted by millions of players" line.
 *   Stage 2, five address bars from her browser history. Mirrors 3:
 *   gamehub.com.login-secure.net/signin (owner login-secure.net),
 *   pixelpaly.com/signin (two letters swapped), snugvault-login.com/unlock
 *   (hyphen glue). Real 2: accounts.gamehub.com/login,
 *   login.pixelplay.com/verify-now.
 *   Stage 3, four logins. A group chat link to gamehub-xp-weekend.net/claim
 *   where the vault stays quiet: stop and read the frame. Her own GameHub
 *   bookmark, a plain page with no badge, the vault fills: log in. A page
 *   after an email link with a huge padlock and "100% SECURE" asking for
 *   her master passphrase, frame reading snugvault-login.com/unlock: close
 *   it, open SnugVault from its own app. The school library computer asking
 *   to remember her PixelPlay password: no.
 *
 * WREN says the briefing, each stage's instruction and the closing line,
 * word for word as written here (scripts/wren-voice-scripts/mission15ext.mjs),
 * and every piece of answer feedback and each debrief question (voice.ts
 * builds those lines from this file; content.test.ts checks them against the
 * script). Spoken text follows scripts/lint-wren-voice-scripts.mjs: no quote
 * marks, no handles or symbols, no capitals for stress, short sentences, and
 * no spoken line opens on a name. */

import type { ExplorersExtension } from "./types";

export const CASE15_EXTENSION: ExplorersExtension = {
  caseNo: 15,
  caseId: "explorers-m15",
  title: "Frame Job",
  minutes: 15,
  solidify: "A perfect mirror and a real login to tell apart, five address bars to read, and four logins where the vault has the last word. The same skills as the case, a step harder.",
  skills: [
    "A page's look proves nothing: the clues live in the address, the arrival and the ask",
    "The frame is the browser's: the page can draw anything, the frame can't be drawn on",
    "The vault only fills on the exact site it saved: its silence is a siren",
  ],

  briefing: {
    text: "Welcome back, Agent. You closed Spoofing, but MIMIC has built a new hall of mirrors, and Hannah keeps getting sent into it. You'll work this one alone, in three stages. It's optional, and nothing rides on it. Your rank stays exactly where it is. It's here to make your skills rock solid. Ready?",
    voice: "/audio/wren/m15-ext-briefing.mp3",
    plan: [
      "Where the clues live: a mirror and a real login. Find the clues, then the proofs, outside the pixels.",
      "Read the frame: five address bars. Really who they claim to be, or a disguise, and why?",
      "When the vault goes quiet: four logins. Make Hannah's call, then say why.",
    ],
  },

  stages: [
    /* --------------------------------------------- stage 1: where the clues live */
    {
      kind: "spot",
      id: "clues",
      title: "Where the clues live",
      minutes: 5,
      instruction:
        "Two login pages, both pixel perfect. One is a mirror, and one is real. Your eyes can't help here. Tap the lines that really tell you which is which.",
      voice: "/audio/wren/m15-ext-s1.mp3",
      docs: [
        {
          id: "mirror",
          app: "BROWSER CAPTURE · PIXELPLAY LOGIN",
          from: "a page Hannah was sent",
          ask: "This PixelPlay login is a mirror. Tap every real clue. None of them are in the pixels.",
          tellLabel: "Clue",
          fineLabel: "Just pixels",
          lines: [
            { id: "logo", text: "The PixelPlay logo: sharp, and in exactly the right colours", why: "Copied in one click, so of course it's perfect. A perfect logo can't tell you anything." },
            { id: "bar", text: "The address bar, in the frame: pixelplay.com-signin.net/login", tell: true, why: "Read it right to left. The owner is com-signin.net, wearing PixelPlay's face." },
            { id: "arrive", text: "How she got here: a link in a message from an account she didn't know", tell: true, why: "Real logins are places you go to. This one was a place she got sent." },
            { id: "fonts", text: "The fonts and buttons, matching the real site exactly", why: "Mirrors copy the fonts as well. Matching pixels prove nothing either way." },
            { id: "ask", text: "The first thing it wants: her password, before it shows her anything", tell: true, why: "A page that wants your login before anything else was built for the login." },
            { id: "footer", text: "The footer: help, privacy and terms, all in the right place", why: "Stolen along with everything else. A footer is just more pixels." },
          ],
          link: "pixelplay.com-signin.net/login",
          done: "Three clues: the address, the arrival and the ask. Not one of them was in the pixels. Now a harder one. The next page is the real thing.",
        },
        {
          id: "real",
          app: "BROWSER CAPTURE · GAMEHUB LOGIN",
          from: "a page Hannah opened herself",
          ask: "This GameHub login is the real one. Tap every line that actually proves it.",
          tellLabel: "Proof",
          fineLabel: "Proves nothing",
          lines: [
            { id: "badge", text: "A big green padlock in the page's banner, with 100% secure under it", why: "The page drew that badge. A mirror can draw exactly the same one, so it proves nothing." },
            { id: "frame", text: "The address bar, in the frame: accounts.gamehub.com/login", tell: true, why: "The frame belongs to the browser, and the owner is gamehub.com. That's real proof." },
            { id: "typed", text: "How she got here: she typed gamehub.com herself", tell: true, why: "She went there on purpose. A mirror can't catch an address you type yourself." },
            { id: "look", text: "The logo, the colours and the fonts, all perfect", why: "The mirror was perfect too. The look can't prove a thing." },
            { id: "vault", text: "Her SnugVault, offering to fill in her GameHub login", tell: true, why: "The vault only fills on the exact site it saved. It just checked the address for her." },
            { id: "millions", text: "A line on the page: trusted by millions of players", why: "Anyone can type that onto a page. It's a claim, not proof." },
          ],
        },
      ],
      solved:
        "Three proofs: the frame, the way she arrived, and the vault. The padlock badge and the perfect look proved nothing at all. The proof always lives outside the pixels.",
    },

    /* --------------------------------------------- stage 2: read the frame */
    {
      kind: "forensics",
      id: "frames",
      title: "Read the frame",
      minutes: 5,
      instruction:
        "Now read the frame itself. Here are five address bars from Hannah's browser history. Is each one really who it claims to be, or a mirror in disguise? Then pick the reason why.",
      voice: "/audio/wren/m15-ext-s2.mp3",
      items: [
        {
          id: "front",
          address: "gamehub.com.login-secure.net/signin",
          brand: "GameHub",
          brandDomain: "gamehub.com",
          real: false,
          owner: "login-secure.net",
          reasons: [
            { text: "gamehub.com is at the front, so it must be real", why: "It's at the front, but the owner sits at the end, just before the slash." },
            { text: "The end is login-secure.net, a stranger's name", correct: true, why: "Right. The two chunks before the first slash are login-secure.net. gamehub.com is just a costume on the front." },
            { text: "The word signin after the slash gives it away", why: "Page names after the slash never decide anything. Read before it." },
            { text: "Real GameHub addresses never have more than one dot", why: "They can. accounts.gamehub.com has two. What matters is the last two chunks." },
          ],
        },
        {
          id: "accounts",
          address: "accounts.gamehub.com/login",
          brand: "GameHub",
          brandDomain: "gamehub.com",
          real: true,
          owner: "gamehub.com",
          reasons: [
            { text: "It starts with accounts, so it's official", why: "Anyone can put accounts at the front. The owner is what counts." },
            { text: "It looks exactly like the GameHub login page", why: "So did the mirrors. The look never settles it. The owner does." },
            { text: "Short addresses like this one are always the real ones", why: "Short mirrors exist too. Read the owner, not the length." },
            { text: "It ends in gamehub.com, just before the slash", correct: true, why: "Right. Whatever sits in front, the owner is gamehub.com. It really is GameHub." },
          ],
        },
        {
          id: "swap",
          address: "pixelpaly.com/signin",
          brand: "PixelPlay",
          brandDomain: "pixelplay.com",
          real: false,
          owner: "pixelpaly.com",
          reasons: [
            { text: "It's far too short to be a fake", why: "Short fakes are easy to make. Check every letter of the owner." },
            { text: "Two letters in the name are swapped", correct: true, why: "Right. Read it letter by letter. The name is different, and a stranger owns it." },
            { text: "It ends in com, so it has to be safe", why: "Anyone can get a name that ends in com. The name in front has to be exactly right." },
            { text: "Sign in pages are always the real thing", why: "Anyone can call a page sign in. Look before the slash." },
          ],
        },
        {
          id: "glue",
          address: "snugvault-login.com/unlock",
          brand: "SnugVault",
          brandDomain: "snugvault.com",
          real: false,
          owner: "snugvault-login.com",
          reasons: [
            { text: "It has snugvault in it, so it must be real", why: "Fakes put the brand's name in all the time. Where it sits is what counts." },
            { text: "The word unlock proves it's the real vault", why: "Words after the slash never decide the owner. Look before it." },
            { text: "Vault companies don't have their own websites at all", why: "They do. The real one is snugvault.com. This just isn't it." },
            { text: "Hyphens glue snugvault onto a brand new name", correct: true, why: "Right. snugvault-login.com is a brand new name, owned by a stranger. It isn't SnugVault." },
          ],
        },
        {
          id: "scary",
          address: "login.pixelplay.com/verify-now",
          brand: "PixelPlay",
          brandDomain: "pixelplay.com",
          real: true,
          owner: "pixelplay.com",
          reasons: [
            { text: "The two chunks before the slash are pixelplay.com", correct: true, why: "Right. Whatever sits around it, the owner is pixelplay.com. It really is PixelPlay." },
            { text: "Real sites never put login at the front of an address", why: "Real sites often do. The front can be anything. Read the owner." },
            { text: "It says verify now, so it must be a fake", why: "Scary words after the slash don't decide anything. The owner does." },
            { text: "Long addresses are always real", why: "Length proves nothing, either way. Read the owner." },
          ],
        },
      ],
      solved:
        "Five address bars read. Two really were GameHub and PixelPlay, and three were mirrors in costume. The frame never lies, Agent. You just have to read it right to left.",
    },

    /* --------------------------------------------- stage 3: when the vault goes quiet */
    {
      kind: "verdict",
      id: "logins",
      title: "When the vault goes quiet",
      minutes: 5,
      instruction:
        "Last stage, Agent. Four logins, four moments. For each one, make Hannah's call. Then pick the reason why.",
      voice: "/audio/wren/m15-ext-s3.mp3",
      context: {
        title: "Hannah's set-up",
        lines: [
          "Her SnugVault keeps her logins for gamehub.com and pixelplay.com.",
          "She has her own bookmarks for GameHub and PixelPlay.",
          "She opens SnugVault from its own app, never from a link.",
        ],
      },
      noun: "login",
      ask: "What's Hannah's move?",
      right: "Right. Now, why?",
      items: [
        {
          id: "quiet",
          evidence: {
            meta: "GROUP CHAT · a link from a classmate",
            text: "Double XP weekend on GameHub! Log in here to claim it. The page looks perfect, but her SnugVault stays quiet. No offer to fill.",
            link: "gamehub-xp-weekend.net/claim",
          },
          choices: [
            { text: "Type her password in by hand" },
            { text: "Stop, and read the address in the frame", correct: true },
            { text: "Refresh the page until the vault fills it in" },
          ],
          hint: "Not quite. Think about what the vault checks before it fills anything.",
          reasons: [
            { text: "The vault is often slow on brand new pages", why: "It isn't slow. It compared the address and refused. That silence is a warning." },
            { text: "Typing by hand is always safer than autofill", why: "Hands don't read addresses. The vault does, and it just said no." },
            { text: "It only fills on the exact site it saved", correct: true, why: "Right. gamehub-xp-weekend.net isn't gamehub.com, so the vault stayed quiet. That silence is a siren." },
            { text: "Claim pages never need a password", why: "A real one might. The trouble is where this page lives, not what it wants." },
          ],
        },
        {
          id: "plain",
          evidence: {
            meta: "HER OWN BOOKMARK · GameHub",
            text: "She opens GameHub from her own bookmark. The page looks a bit plain, with no padlock badge anywhere on it. Her SnugVault offers to fill her login straight away.",
          },
          choices: [
            { text: "Leave, a real page would show a padlock badge" },
            { text: "Type it by hand, to be careful" },
            { text: "Let the vault fill it, and log in", correct: true },
          ],
          hint: "Not quite. Forget the look. Think about how she got there, and what her vault just did.",
          reasons: [
            { text: "Her bookmark and her vault both check out", correct: true, why: "Right. She went there herself, and the vault matched the exact address. A plain page is still the real page." },
            { text: "Plain pages are always the real ones", why: "Mirrors can look plain too. The look never settles it, either way." },
            { text: "Padlock badges only ever appear on fake pages", why: "Any page can draw a badge, real or fake. It proves nothing either way." },
            { text: "Autofill fills every page, so it proves nothing", why: "It doesn't fill every page. It only fills where the address matches." },
          ],
        },
        {
          id: "master",
          evidence: {
            meta: "A PAGE · reached from an email",
            text: "A page with a huge padlock and 100% SECURE across its banner asks for her SnugVault master passphrase. The address bar in the frame reads snugvault-login.com/unlock.",
          },
          choices: [
            { text: "Type it in, because the padlock badge is green" },
            { text: "Type it, then change it after" },
            { text: "Close it, and open SnugVault's own app", correct: true },
          ],
          hint: "Not quite. Read the frame, not the banner. Then think about where her vault really lives.",
          reasons: [
            { text: "Green padlocks are only ever drawn by fakes", why: "Real pages can draw badges too. A badge proves nothing either way. The frame does." },
            { text: "The frame names snugvault-login.com, a stranger", correct: true, why: "Right. The banner is the page talking. The frame is the browser, and it names a stranger." },
            { text: "Changing it straight after would undo any damage", why: "Too late by then. With the master passphrase, a stranger can open every login in her vault." },
            { text: "A web page can never steal a master passphrase", why: "It can, the moment she types it in. That's what this page was built for." },
          ],
        },
        {
          id: "library",
          evidence: {
            meta: "SCHOOL LIBRARY COMPUTER · after homework club",
            text: "She logs in to PixelPlay on a shared computer. The browser asks: Remember this password on this computer?",
          },
          choices: [
            { text: "Yes, to save time" },
            { text: "No, not on a shared computer", correct: true },
            { text: "Yes, nobody else here plays PixelPlay" },
          ],
          hint: "Not quite. Whose computer is this, really?",
          reasons: [
            { text: "Saved passwords slow the computer down", why: "Speed isn't it. The saved password is the risk." },
            { text: "The school can read every saved password", why: "Nothing here says so. The risk is the next person in that seat." },
            { text: "PixelPlay doesn't allow saved passwords anywhere", why: "Nothing stops it. That's why she has to say no herself." },
            { text: "It remembers for whoever sits down next", correct: true, why: "Right. A shared computer remembers for everyone. The next person would walk straight into her PixelPlay." },
          ],
        },
      ],
      solved:
        "Four logins, four right calls. A quiet vault means stop. Her own bookmark and a matching vault mean go. And the master passphrase only goes into SnugVault's own app. Eyes retired, Agent.",
    },
  ],

  /* Shown in this order, never shuffled. The right one sits second, third,
   * first, fourth and second; content.test.ts keeps it varied. */
  reflection: [
    {
      q: "The mirror and the real login both looked perfect. Why couldn't the look settle it?",
      skill: "Perfect isn't proof",
      options: [
        { text: "Real sites always use slightly sharper logos and fonts", reason: "They were the same. Mirrors copy the real logo, so sharpness can't help." },
        { text: "Mirrors copy the real page, pixel for pixel", correct: true, reason: "Right. The look is stolen, so it proves nothing. The clues live in the address, the arrival and the ask." },
        { text: "Fake pages always load more slowly", reason: "Mirrors are small, so they're often faster. Speed proves nothing." },
        { text: "You have to zoom in to see the difference", reason: "Zooming finds nothing. The pixels are copied exactly." },
      ],
    },
    {
      q: "The real GameHub page had a padlock badge in its banner. Why trust the frame, not the badge?",
      skill: "The frame can't lie",
      options: [
        { text: "Badges are only ever drawn on fake pages", reason: "Real pages draw them too, like the real GameHub one. A badge proves nothing either way." },
        { text: "The frame is bigger, so it's easier to read", reason: "Size isn't it. The frame is the part no page can draw on." },
        { text: "A page can draw anything, except on the frame", correct: true, reason: "Right. The frame is the browser's turf. The page belongs to whoever made it." },
        { text: "Green badges only mean the page loaded properly", reason: "A badge means nothing at all. The page drew it, so it says whatever the page wants." },
      ],
    },
    {
      q: "Why did it matter that Hannah typed gamehub.com herself?",
      skill: "Arrive on your own terms",
      options: [
        { text: "A mirror can't catch an address she types", correct: true, reason: "Right. Places you go to on purpose can't be swapped for a mirror. Places you get sent to can." },
        { text: "Typing the address makes the page load faster", reason: "Speed has nothing to do with it. Where she ends up does." },
        { text: "Typed addresses switch on the padlock badge", reason: "The badge is part of the page. Typing changes where she goes, not what the page draws." },
        { text: "Every link in a message is a fake", reason: "Not every one. But a link can send you anywhere, and a typed address can't." },
      ],
    },
    {
      q: "The vault went quiet on a perfect-looking page. Why is that silence a siren?",
      skill: "The vault smells lies",
      options: [
        { text: "It goes quiet whenever the internet is slow", reason: "It doesn't. It went quiet because it checked the address and said no." },
        { text: "It means her password has run out", reason: "Passwords don't run out like that. The vault refused the address." },
        { text: "It's asking her to type the password herself", reason: "That's exactly what the mirror hopes she'll do. The silence means stop." },
        { text: "It only fills on the exact site it saved", correct: true, reason: "Right. The vault reads the address her eyes skip. Quiet means wrong address, so it's a mirror." },
      ],
    },
    {
      q: "The mirror wanted her master passphrase. Why does it only ever go into SnugVault's own app?",
      skill: "Guard the master key",
      options: [
        { text: "Typing it on a website is always slower", reason: "Speed isn't it. Who is asking for it is." },
        { text: "A mirror can ask, and it opens everything", correct: true, reason: "Right. One master passphrase opens every login in the vault. A mirror would love that." },
        { text: "Master passphrases only work inside the app", reason: "It's not about where it works. It's about who's asking for it." },
        { text: "The vault changes it every week anyway, so it's fine", reason: "It doesn't change by itself. That's why it's worth guarding." },
      ],
    },
  ],

  debrief: {
    proved: [
      "You found the three clues on a perfect mirror and the three proofs on the real login. None of them were in the pixels.",
      "You read five address bars right to left and caught all three mirrors.",
      "You made four login calls with the frame, the vault and her own bookmark, and kept her master passphrase away from a mirror.",
    ],
    text: "Mirrors smashed, Agent. You found the clues outside the pixels, read every frame right to left, and let the vault do the checking. MIMIC can copy any face he likes. He still can't copy an address. Extension done.",
    voice: "/audio/wren/m15-ext-debrief.mp3",
  },
};
