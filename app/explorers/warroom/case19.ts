/**
 * Block 4 · Case 019 "Static Rising" — the whole field — for THE WAR ROOM runtime.
 *
 * Block 4 = THE LONG GAME. Case 19 = synthesis: attacks aren't one trick, they're
 * a CAMPAIGN of stages (recon -> lure -> access -> harvest -> spread). You learn
 * to read the chain, break it at any link, stack defence in depth (no single point
 * of failure), and run incident command when something gets through. Signature
 * mechanic: CONNECT (alert -> stage, weakness -> defence layer) + PIN. Boss "All
 * Frequencies": you're incident commander on a coordinated multi-stage attack.
 * PHANTOM HOOK leads point to one coordinating hand. Curriculum row M19.
 */

import type { WarCase } from "./case16";

export const case19War: WarCase = {
  id: "explorers-m19",
  caseNumber: "CASE 019",
  title: "Static Rising",
  actor: "ALL FREQUENCIES",
  accent: "#E8384F",
  theme: { backdrop: "convergence", matrix: ["#E8384F", "#34E1FF", "#3BF57E", "#FFB23E", "#B98BFF"], accentHi: "#FF8A94" },
  open: [
    "This is a big one, Agent. Until now, you've faced one attacker at a time. Real trouble doesn't work like that. A serious attack is a campaign. It's a chain of stages, run patiently, and often by a whole crew.",
    "The board's lighting up on every frequency at once. There's research, bait, a break-in, theft, and spread. Your job today is to see the whole chain, not just one alert, and to learn where to cut it.",
    "You'll learn seven skills to read a campaign, stack your defences in layers, and take command when something slips through. Then there's a boss and a test. Let's put the whole programme together.",
  ],
  openVoice: ["/audio/wren/m19w-open-1.mp3", "/audio/wren/m19w-open-2.mp3", "/audio/wren/m19w-open-3.mp3"],

  skills: [
    /* 1 · a campaign is a chain (CONNECT stages in order) */
    {
      n: 1,
      title: "An attack is a chain",
      goal: "Serious attacks run in stages. See the chain and you can break it.",
      journalNote: "A serious attack is a chain of links, not one big move, and a chain is only as strong as its weakest link. See the whole chain and you only need to snap ONE to win. You don't need to be perfect at every stage, just break one.",
      board: "THE KILL CHAIN",
      learn: [
        { t: "wren", text: "First, here's the big shift. A real attack isn't one trick. It's a chain of stages, each one setting up the next. Recon is where they research the target. The lure is where they bait you in. Access is where they get in. Harvest is where they take what they came for. Spread is where they use you to reach others. Here's the gift in that. A chain has links, and you only have to break one. Stop any single stage, and the whole campaign fails. Let's put the stages in order.", voice: "/audio/wren/m19w-s1-learn.mp3" },
      ],
      practice: [
        {
          t: "sequence",
          prompt: "Tap the five stages into the order the chain actually runs:",
          cards: [
            { id: "recon", label: "Recon", sub: "they research you" },
            { id: "lure", label: "Lure", sub: "they send the bait" },
            { id: "access", label: "Access", sub: "they get in" },
            { id: "harvest", label: "Harvest", sub: "they take what they came for" },
            { id: "spread", label: "Spread", sub: "they use you to reach others" },
          ],
          ok: "That's the chain. It runs recon, lure, access, harvest, and spread. Each link depends on the one before it, and that's your advantage. You don't have to be perfect at every stage. You just have to break one link to stop the whole thing.",
          okVoice: "/audio/wren/m19w-s1-ok.mp3",
        },
        {
          t: "choose",
          prompt: "The campaign is a chain of five links. To stop the whole thing, how many links do you need to break?",
          options: [
            { label: "Just one, break any single link and the chain fails", outcome: "good", then: [{ t: "wren", text: "Exactly. A chain only works if every link holds. Break recon, or the lure, or access, and the whole campaign collapses. You never have to be perfect at all five.", voice: "/audio/wren/m19w-s1-q2ok.mp3" }] },
            { label: "All five, or the attack keeps going", outcome: "bad", then: [{ t: "wren", text: "Here's the good news. You don't need all five. One broken link stops the chain. Try again.", voice: "/audio/wren/m19w-s1-q2bad.mp3" }] },
            { label: "None, once a campaign starts it can't be stopped", outcome: "bad", then: [{ t: "wren", text: "It can be stopped. Break a single stage, and the rest can't follow. Try again.", voice: "/audio/wren/m19w-s1-q2bad2.mp3" }] },
          ],
        },
        {
          t: "pin",
          prompt: "Pin the THREE that are real links in an attack chain:",
          need: 3,
          cards: [
            { label: "Recon, researching the target", good: true, sub: "" },
            { label: "Access, the actual break-in", good: true, sub: "" },
            { label: "Spread, using you to reach others", good: true, sub: "" },
            { label: "Warranty, they refund your money", good: false, sub: "not a stage" },
            { label: "Applause, they cheer you on", good: false, sub: "not a stage" },
          ],
          ok: "Right. Recon, access and spread are all real links in the chain. Break any one and the campaign stalls.",
          okVoice: "/audio/wren/m19w-s1-q3ok.mp3",
        },
      ],
    },

    /* 2 · recon */
    {
      n: 2,
      title: "Stage one: recon",
      goal: "They research you first. A small footprint gives them less to use.",
      journalNote: "Giving away your routine online is like leaving a note on your door saying exactly when you're out. Recon is just a stranger reading what you've already posted. A smaller public footprint gives them less to work with. Think before posting anything that reveals a pattern, like where you are and when.",
      board: "STAGE · RECON",
      learn: [
        { t: "wren", text: "Stage one is recon. Before a skilled attacker sends a single message, they study you. They look at your posts, your school, your friends, and your routine, all those data crumbs from earlier cases. Why? It's so the bait can be personal and believable. A message from your football coach about Saturday works far better than one that starts with 'Dear user'. Your defence at this stage is the smaller footprint you already learned. Less public data means weaker, more generic bait. Recon is where you starve them first.", voice: "/audio/wren/m19w-s2-learn.mp3" },
      ],
      practice: [
        {
          t: "choose",
          prompt: "Attackers do recon before striking. How do you weaken their recon?",
          options: [
            { label: "Keep a small public footprint, less data to research", outcome: "good", then: [{ t: "wren", text: "Exactly, and it ties the whole programme together. The less you leave public, the more generic and easy-to-spot their bait has to be. A locked-down footprint makes stage one fail before it starts.", voice: "/audio/wren/m19w-s2-ok.mp3" }] },
            { label: "Post more so they get confused by all of it", outcome: "bad", then: [{ t: "wren", text: "More data doesn't confuse them. It feeds them, and it makes the bait more personal and convincing. Shrink the footprint instead. Try again.", voice: "/audio/wren/m19w-s2-bad.mp3" }] },
            { label: "Nothing, recon can't be stopped", outcome: "bad", then: [{ t: "wren", text: "You can absolutely weaken it, by giving them less to find. A small footprint is a real defence. Try again.", voice: "/audio/wren/m19w-s2-bad2.mp3" }] },
          ],
        },
        {
          t: "connect",
          prompt: "Link each public detail to what recon learns from it:",
          left: [
            { id: "school", label: "Your school and timetable, posted publicly" },
            { id: "routine", label: "Photos tagged at football every Saturday" },
            { id: "friends", label: "Your friends list is public" },
          ],
          right: [
            { id: "place", label: "Where to find you in person" },
            { id: "when", label: "When you're there, your routine" },
            { id: "who", label: "Who to impersonate to fool you" },
          ],
          pairs: [["school", "place"], ["routine", "when"], ["friends", "who"]],
          ok: "See how ordinary posts become a research file? Each public crumb tells them where you are, when you're there, and who to pretend to be. Less public data means weaker recon.",
          okVoice: "/audio/wren/m19w-s2-q2ok.mp3",
        },
        {
          t: "pin",
          prompt: "Pin the TWO habits that give recon LESS to find:",
          need: 2,
          cards: [
            { label: "Set your profile to friends-only", good: true, sub: "" },
            { label: "Keep your school and routine off public posts", good: true, sub: "" },
            { label: "Post your daily schedule for everyone", good: false, sub: "feeds recon" },
            { label: "Make your friends list fully public", good: false, sub: "hands them who to fake" },
          ],
          ok: "Right. A friends-only profile and a quiet routine leave recon with almost nothing to work with.",
          okVoice: "/audio/wren/m19w-s2-q3ok.mp3",
        },
      ],
    },

    /* 3 · lure (CONNECT lure -> actor) */
    {
      n: 3,
      title: "Stage two: the lure",
      goal: "The bait wears many faces. Recognise the trick behind each one.",
      journalNote: "The bait wears a different face every time (flattery, a fake friend, a too-good deal), but it's still a hook underneath. Recognise the trick, not just the costume. When something feels flattering or too good, ask what trick might be underneath.",
      board: "STAGE · LURE",
      learn: [
        { t: "wren", text: "Stage two is the lure, the bait that gets you to click, tell, or install. You've met all its faces already. An urgent link saying your account is locked is phishing. A too-good free prize is a scam hook. A cloned voice or a fake video is synthetic media. A flattering offer is recruitment. They're different masks with the same goal, which is to get you to act fast without thinking. Naming the trick behind the bait is how you stay calm. Let's match a few lures to the play behind them.", voice: "/audio/wren/m19w-s3-learn.mp3" },
      ],
      practice: [
        {
          t: "connect",
          prompt: "Link each lure to the play behind it:",
          left: [
            { id: "lock", label: "\"Your account is locked, click to fix\"" },
            { id: "voice", label: "A voice note that sounds just like your friend" },
            { id: "prize", label: "\"You won! Just pay a small fee to claim\"" },
          ],
          right: [
            { id: "phish", label: "Phishing, fake urgency to grab a login" },
            { id: "synth", label: "Synthetic media, a faked voice" },
            { id: "scam", label: "Advance-fee scam, pay-to-win-nothing" },
          ],
          pairs: [["lock", "phish"], ["voice", "synth"], ["prize", "scam"]],
          ok: "Nicely read. Fake urgency is phishing. A too-perfect voice is synthetic media. And paying a fee to claim your prize is the oldest scam there is. The lure changes clothes, but you know every one of them by name now.",
          okVoice: "/audio/wren/m19w-s3-ok.mp3",
          bad: "Not quite. A fake-urgent login link is phishing. A suspiciously perfect voice is synthetic media. And paying to claim your prize is an advance-fee scam. Match them up. Try again.",
          badVoice: "/audio/wren/m19w-s3-bad.mp3",
        },
        {
          t: "choose",
          prompt: "A message shouts 'ACT NOW or your account is deleted in 10 minutes!' What's the biggest tell it's a lure?",
          options: [
            { label: "The rushed urgency, pushing you to act without thinking", outcome: "good", then: [{ t: "wren", text: "Exactly. Every lure wears a different mask, but they all share one goal. They want you to act fast, before you can think. Slow down, and the trick falls apart.", voice: "/audio/wren/m19w-s3-q2ok.mp3" }] },
            { label: "It used your name, so it must be genuine", outcome: "bad", then: [{ t: "wren", text: "A name is easy to find in recon. The real tell is the panic and pressure. Try again.", voice: "/audio/wren/m19w-s3-q2bad.mp3" }] },
            { label: "It arrived first thing in the morning", outcome: "bad", then: [{ t: "wren", text: "The time of day means nothing. The manufactured urgency is the giveaway. Try again.", voice: "/audio/wren/m19w-s3-q2bad2.mp3" }] },
          ],
        },
        {
          t: "pin",
          prompt: "Pin the THREE that are common faces of a lure:",
          need: 3,
          cards: [
            { label: "An urgent 'your account is locked' link", good: true, sub: "" },
            { label: "A too-good-to-be-true free prize", good: true, sub: "" },
            { label: "A voice note faked to sound like a friend", good: true, sub: "" },
            { label: "A calm message with no rush and nothing to click", good: false, sub: "not a lure" },
            { label: "A friend saying hello to you in person", good: false, sub: "not a lure" },
          ],
          ok: "Right. Fake urgency, a fake prize, and a faked voice are all lures in disguise. Name the trick and you stay calm.",
          okVoice: "/audio/wren/m19w-s3-q3ok.mp3",
        },
      ],
    },

    /* 4 · access */
    {
      n: 4,
      title: "Stage three: access",
      goal: "The break-in. Strong, unique logins and two-step verification slam this door.",
      journalNote: "A unique password with a second lock is a door that doesn't open even with the right-looking key. The break-in stage is where strong logins do their real work. This is the door that slams the whole attack shut. Make sure your most important accounts have both a unique password and a second lock.",
      board: "STAGE · ACCESS",
      learn: [
        { t: "wren", text: "Stage three is access, the actual break-in. If the lure works and you hand over a password or run their file, they're in. This is exactly why the basics matter so much. A strong, unique password means one stolen login doesn't open your other doors. And two-step verification, like that code on your phone, stops them even if they have your password. Access is the stage where your everyday habits do the heavy lifting. They're boring defences, with a huge payoff.", voice: "/audio/wren/m19w-s4-learn.mp3" },
      ],
      practice: [
        {
          t: "choose",
          prompt: "An attacker has phished one of your passwords. What stops them getting in?",
          options: [
            { label: "Two-step verification, and a password unique to that site", outcome: "good", then: [{ t: "wren", text: "Exactly. Two-step verification blocks them, even with the password. And because you never reuse it, that one leak can't open your other accounts. The access stage dies on your boring, brilliant basics.", voice: "/audio/wren/m19w-s4-ok.mp3" }] },
            { label: "Nothing, one password lost means everything lost", outcome: "bad", then: [{ t: "wren", text: "Not if you use unique passwords and two-step verification. Then one leak stays small, and the login still fails. Try again.", voice: "/audio/wren/m19w-s4-bad.mp3" }] },
            { label: "Reusing that password everywhere for convenience", outcome: "bad", then: [{ t: "wren", text: "That's the opposite of a defence, because one leak would then open everything. Unique passwords and two-step verification are the fix. Try again.", voice: "/audio/wren/m19w-s4-bad2.mp3" }] },
          ],
        },
        {
          t: "connect",
          prompt: "Link each defence to what it does at the access stage:",
          left: [
            { id: "unique", label: "A different password for every site" },
            { id: "twofa", label: "A two-step verification code on your phone" },
            { id: "manager", label: "A password manager" },
          ],
          right: [
            { id: "contain", label: "One leak can't open your other doors" },
            { id: "block", label: "Blocks the login even with the password" },
            { id: "easy", label: "Makes strong, unique passwords easy to keep" },
          ],
          pairs: [["unique", "contain"], ["twofa", "block"], ["manager", "easy"]],
          ok: "That's the access door slammed shut. Unique passwords contain a leak, two-step verification blocks a stolen login, and a password manager makes it all painless.",
          okVoice: "/audio/wren/m19w-s4-q2ok.mp3",
        },
        {
          t: "pin",
          prompt: "Pin the TWO habits that slam the access door shut:",
          need: 2,
          cards: [
            { label: "A different password for every account", good: true, sub: "" },
            { label: "Two-step verification on your important accounts", good: true, sub: "" },
            { label: "One easy password reused everywhere", good: false, sub: "one leak opens all" },
            { label: "Sharing your password with online friends", good: false, sub: "hands them the key" },
          ],
          ok: "Right. Unique passwords and two-step verification are the two habits that stop the break-in cold.",
          okVoice: "/audio/wren/m19w-s4-q3ok.mp3",
        },
      ],
    },

    /* 5 · harvest & spread */
    {
      n: 5,
      title: "Stages four and five: harvest & spread",
      goal: "They steal, then pivot to your contacts. Spotting it fast limits the damage.",
      journalNote: "Once they're in, they don't just take, they use your account to cast the net wider. The fastest response shrinks the damage the most. Spotting it quickly is what limits how far it spreads. If you ever see your own account send something you didn't, act immediately.",
      board: "STAGE · HARVEST",
      learn: [
        { t: "wren", text: "Stages four and five are harvest and spread. Once they're in, they grab what they want, like data, money, or files. Then they pivot. They use your account to hit your friends, because a message from you is trusted. This is why noticing fast matters so much. Strange logins, messages you didn't send, and money you didn't spend all mean harvest and spread are in progress. Catching it early is the difference between a small mess and a disaster that rolls through everyone you know.", voice: "/audio/wren/m19w-s5-learn.mp3" },
      ],
      practice: [
        {
          t: "choose",
          prompt: "Friends say they got weird links 'from you' that you never sent. What's happening, and what matters most?",
          options: [
            { label: "Spread stage, act fast to contain it before it reaches more people", outcome: "good", then: [{ t: "wren", text: "Right. Your account is being used to spread the attack, and speed is everything now. The faster you notice and act, the fewer of your friends get pulled in. Early spotting shrinks the damage.", voice: "/audio/wren/m19w-s5-ok.mp3" }] },
            { label: "Ignore it, it's their problem now", outcome: "bad", then: [{ t: "wren", text: "It's very much your problem. Your account is the source, and every minute it spreads further. Act fast to contain it. Try again.", voice: "/audio/wren/m19w-s5-bad.mp3" }] },
            { label: "Wait a few days to see if it stops", outcome: "bad", then: [{ t: "wren", text: "Waiting is exactly what lets it roll through your contacts. The spread stage rewards speed, so move now. Try again.", voice: "/audio/wren/m19w-s5-bad2.mp3" }] },
          ],
        },
        {
          t: "connect",
          prompt: "Link each warning sign to the stage it reveals:",
          left: [
            { id: "msgs", label: "Messages you didn't send going to your friends" },
            { id: "money", label: "Money gone that you didn't spend" },
            { id: "login", label: "A login from a country you've never visited" },
          ],
          right: [
            { id: "spread", label: "Spread, your account hitting others" },
            { id: "harvest", label: "Harvest, they took what they came for" },
            { id: "access", label: "Access, someone else got in" },
          ],
          pairs: [["msgs", "spread"], ["money", "harvest"], ["login", "access"]],
          ok: "That's reading the attack live. Odd messages mean spread, missing money means harvest, and a strange login means access. Spot them fast and you cut the damage.",
          okVoice: "/audio/wren/m19w-s5-q2ok.mp3",
        },
        {
          t: "pin",
          prompt: "Pin the THREE signs that harvest or spread may be happening:",
          need: 3,
          cards: [
            { label: "Friends getting links you never sent", good: true, sub: "" },
            { label: "Strange logins on your account", good: true, sub: "" },
            { label: "Purchases you didn't make", good: true, sub: "" },
            { label: "A normal login from your own phone", good: false, sub: "that's just you" },
            { label: "A friend liking your post", good: false, sub: "totally normal" },
          ],
          ok: "Right. Messages you didn't send, strange logins, and purchases you didn't make are all alarms. Catch them early and the mess stays small.",
          okVoice: "/audio/wren/m19w-s5-q3ok.mp3",
        },
      ],
    },

    /* 6 · defence in depth (PIN the layers) */
    {
      n: 6,
      title: "Defence in depth",
      goal: "Stack layers so no single mistake is fatal. No one point of failure.",
      journalNote: "Defence in depth is wearing a seatbelt AND having airbags. You hope never to need either, but one failing doesn't mean disaster, because the next layer catches you. No single mistake should ever be fatal on its own. Stack more than one defence on your most important accounts.",
      board: "THE LAYERS",
      learn: [
        { t: "wren", text: "Here's the master idea, defence in depth. You will never be perfect. One day you'll misjudge a message, and everyone does. So the goal isn't a single perfect wall. It's layers, so that when one fails, another catches you. Scepticism catches most lures. Unique passwords limit a leak. Two-step verification blocks a stolen password. Updates close known holes. Backups mean even a disaster isn't the end. Having no single point of failure is how pros stay safe. Let's pin the layers.", voice: "/audio/wren/m19w-s6-learn.mp3" },
      ],
      practice: [
        {
          t: "pin",
          prompt: "Pin the THREE that add real defensive LAYERS:",
          need: 3,
          cards: [
            { label: "Turn on two-step verification for important accounts", good: true, sub: "" },
            { label: "Keep devices and apps updated", good: true, sub: "" },
            { label: "Back up what you can't lose", good: true, sub: "" },
            { label: "Rely on one perfect password for everything", good: false, sub: "single point of failure" },
            { label: "Assume you'll never be fooled", good: false, sub: "everyone slips once" },
          ],
          ok: "That's depth. Two-step verification, updates, and backups each catch a different failure, so no single slip is fatal. The two you left are the trap. One master password is a single point of failure, and so is believing you'll never be fooled. Layers beat walls.",
          okVoice: "/audio/wren/m19w-s6-ok.mp3",
          bad: "Careful, because two of those are single points of failure. One is using one password for everything, and the other is assuming you'll never slip. Pin the moves that add independent layers. Those are two-step verification, updates, and backups.",
          badVoice: "/audio/wren/m19w-s6-bad.mp3",
        },
        {
          t: "choose",
          prompt: "Why stack several layers instead of trusting one great defence?",
          options: [
            { label: "Because you'll slip one day, and another layer catches you", outcome: "good", then: [{ t: "wren", text: "Exactly. Nobody is perfect forever. Layers mean the day you misjudge one thing, the next defence is still standing between you and disaster.", voice: "/audio/wren/m19w-s6-q2ok.mp3" }] },
            { label: "Because one strong wall never fails", outcome: "bad", then: [{ t: "wren", text: "Any single wall can fail. That's the whole reason for layers. Try again.", voice: "/audio/wren/m19w-s6-q2bad.mp3" }] },
            { label: "Because having more passwords is the real goal", outcome: "bad", then: [{ t: "wren", text: "The goal isn't more passwords. It's independent layers that catch different failures. Try again.", voice: "/audio/wren/m19w-s6-q2bad2.mp3" }] },
          ],
        },
        {
          t: "connect",
          prompt: "Link each layer to the failure it catches:",
          left: [
            { id: "twofa", label: "Two-step verification" },
            { id: "unique", label: "Unique passwords" },
            { id: "backup", label: "Backups" },
          ],
          right: [
            { id: "stolen", label: "Catches a stolen password" },
            { id: "leak", label: "Keeps one leak from opening everything" },
            { id: "lost", label: "Saves you if data is lost or locked up" },
          ],
          pairs: [["twofa", "stolen"], ["unique", "leak"], ["backup", "lost"]],
          ok: "That's defence in depth. Each layer catches a different failure, so no single slip can take you down.",
          okVoice: "/audio/wren/m19w-s6-q3ok.mp3",
        },
      ],
    },

    /* 7 · incident command (PIN) */
    {
      n: 7,
      title: "Take command",
      goal: "When something gets through: contain, tell an adult, recover, report. In order.",
      journalNote: "When something does get through, panicking alone is like trying to put out a fire without calling anyone. The right order is contain it, tell an adult, recover, report, every time, in that order. Staying calm and following the order beats freezing or hiding. If something ever goes wrong, run through contain, tell an adult, recover, report, in order.",
      board: "ACTION PLAN",
      learn: [
        { t: "wren", text: "This is the last skill, and it's about the moment it goes wrong, because sometimes it will. Don't panic. Take command. There's an order that works. First, contain it. Disconnect, log out everywhere, and stop the bleeding. Next, tell a trusted adult straight away, because you don't handle a real incident alone. Then recover. Change your passwords from a clean device, and restore from a backup. And report it, to the platform and to a grown-up who can escalate it. Stay calm, take it in order, and don't do it alone. That's incident command, and it turns a disaster into a bad afternoon.", voice: "/audio/wren/m19w-s7-learn.mp3" },
      ],
      practice: [
        {
          t: "pin",
          prompt: "Pin the THREE first moves of taking command when you're hacked:",
          need: 3,
          cards: [
            { label: "Contain it, log out everywhere, disconnect", good: true, sub: "" },
            { label: "Tell a trusted adult right away", good: true, sub: "" },
            { label: "Change passwords from a clean device", good: true, sub: "" },
            { label: "Keep it secret so nobody knows", good: false, sub: "you need help" },
            { label: "Panic and do everything at once", good: false, sub: "calm and in order" },
          ],
          ok: "That's command. You contain it, tell an adult, and recover, calmly and in order, never alone and never in secret. The two you left are what make incidents worse. Those are hiding it, and panicking. You just turned a nightmare into a checklist.",
          okVoice: "/audio/wren/m19w-s7-ok.mp3",
          bad: "Careful, because two of those make it worse. Keeping it secret means no help, and panicking means mistakes. Pin the calm moves, in order. Contain it, tell an adult, and recover.",
          badVoice: "/audio/wren/m19w-s7-bad.mp3",
        },
        {
          t: "choose",
          prompt: "You realise your account is hacked. What's the very first move?",
          options: [
            { label: "Contain it: log out everywhere and disconnect", outcome: "good", then: [{ t: "wren", text: "Exactly. Contain it first and stop the bleeding. Then tell an adult, and recover. Calm and in order beats panic every time.", voice: "/audio/wren/m19w-s7-q2ok.mp3" }] },
            { label: "Say nothing and hope it quietly passes", outcome: "bad", then: [{ t: "wren", text: "Silence lets it spread and means no help. Contain it, then tell a trusted adult. Try again.", voice: "/audio/wren/m19w-s7-q2bad.mp3" }] },
            { label: "Panic and try ten things all at once", outcome: "bad", then: [{ t: "wren", text: "Panic causes mistakes. Take it in order, and contain it first. Try again.", voice: "/audio/wren/m19w-s7-q2bad2.mp3" }] },
          ],
        },
        {
          t: "connect",
          prompt: "Link each command step to what it does:",
          left: [
            { id: "contain", label: "Contain" },
            { id: "tell", label: "Tell a trusted adult" },
            { id: "recover", label: "Recover" },
          ],
          right: [
            { id: "stop", label: "Stops the bleeding right now" },
            { id: "help", label: "So you never handle it alone" },
            { id: "fix", label: "Change passwords, restore from backup" },
          ],
          pairs: [["contain", "stop"], ["tell", "help"], ["recover", "fix"]],
          ok: "That's incident command. Contain it so it stops, tell an adult so you're not alone, and then recover, calmly and in order.",
          okVoice: "/audio/wren/m19w-s7-q3ok.mp3",
        },
      ],
    },
  ],

  boss: {
    board: "ALL FREQUENCIES · COORDINATED",
    intro: "This is the big one, Agent. Every frequency is lighting up at once. It's a coordinated campaign, hitting you and your friends across all five stages. You're not just a target now. You're the incident commander. Read each alert for its stage, apply the right layer, and command the response. You'll get no hints from me. Stay calm, and break the chain.",
    introVoice: "/audio/wren/m19w-boss-intro.mp3",
    phases: [
      {
        name: "Name the stage",
        steps: [
          { t: "note", text: "INCOMING · three alerts at once, all part of one campaign" },
          {
            t: "connect",
            prompt: "Triage. Link each alert to the campaign stage it belongs to:",
            left: [
              { id: "dig", label: "A stranger has been liking and screenshotting your old posts" },
              { id: "dm", label: "An urgent DM: 'verify your account or lose it, click here'" },
              { id: "send", label: "Friends got scam links 'from your account'" },
            ],
            right: [
              { id: "recon", label: "Recon, researching you" },
              { id: "lure", label: "Lure, the bait to get you to act" },
              { id: "spread", label: "Spread, using you to hit others" },
            ],
            pairs: [["dig", "recon"], ["dm", "lure"], ["send", "spread"]],
          },
          { t: "note", text: "TRIAGE DONE · recon, lure, and spread all active. One coordinated hand." },
        ],
      },
      {
        name: "Apply the layers",
        steps: [
          {
            t: "connect",
            prompt: "Now defend. Link each threat to the layer that stops it:",
            left: [
              { id: "recon", label: "They're researching your public data" },
              { id: "phish", label: "The phishing link wants your password" },
              { id: "steal", label: "One password may already be leaked" },
            ],
            right: [
              { id: "foot", label: "Shrink your public footprint" },
              { id: "skept", label: "Don't click, verify through the real app" },
              { id: "twofa", label: "Two-step verification blocks a stolen password" },
            ],
            pairs: [["recon", "foot"], ["phish", "skept"], ["steal", "twofa"]],
          },
          { t: "note", text: "LAYERS UP · footprint shrunk · link refused · two-step holding. The chain is breaking." },
        ],
      },
      {
        name: "Command the response",
        steps: [
          { t: "note", text: "One account did get compromised and is spreading. You're in command." },
          {
            t: "flip",
            prompt: "Decide, then flip the card to see what the campaign does with your call.",
            you: {
              kind: "choice",
              label: "One account compromised, spreading",
              prompt: "What's the right FIRST move as incident commander?",
              options: [
                { label: "Contain it, tell a trusted adult, then recover, calm and in order", outcome: "good" },
                { label: "Try to fix everything yourself in secret", outcome: "bad" },
                { label: "Panic and change nothing", outcome: "bad" },
              ],
            },
            them: {
              label: "The campaign's spread tracker",
              whenGood: "SPREAD HALTED · adult informed, passwords rotated, report filed · campaign stopped",
              whenBad: "SPREAD CONTINUES · alone, hidden, or frozen · the campaign runs its course",
            },
          },
        ],
      },
    ],
    win: "Outstanding command, Agent. A coordinated campaign came at you on every frequency at once, through recon, lure, access, harvest, and spread, and you didn't flinch. You named each stage, stacked your layers, and broke the chain. And when one link got through, you took command, calmly, in order, and not alone. That's the whole programme working as one. There's one last thing. Look at the timing, the patience, and the way all five frequencies moved together. That isn't the work of separate crooks. That's one hand conducting them, and we've seen its fingerprint before. It's COORD. Case twenty is where we find out who.",
    winVoice: "/audio/wren/m19w-boss-win.mp3",
  },

  test: {
    intro: "There's one last thing before I sign this off, and that's the test. It's a fresh set with no hints, and you need to pass. Put the whole campaign to work, from start to finish. Ready?",
    introVoice: "/audio/wren/m19w-test-intro.mp3",
    passVoice: "/audio/wren/m19w-test-pass.mp3",
    failVoice: "/audio/wren/m19w-test-fail.mp3",
    pass: 11,
    questions: [
      { scenario: "A serious attack runs recon, lure, access, harvest, spread.", ask: "What's your big advantage?", options: [{ label: "You only need to break one link to stop it", correct: true }, { label: "You must be completely perfect at every stage" }, { label: "Nothing at all can really be done about it" }], why: { ask: "Why does breaking just ONE stage stop the whole chain, when the attacker needs all five to work?", options: [{ label: "Because each stage needs the one before it to work", correct: true }, { label: "Because the first stage is the only one that matters" }, { label: "Because attackers always give up after one failure" }] } },
      { scenario: "You spot and delete an attacker's bait before you ever click it.", ask: "What happens to the rest of their campaign?", options: [{ label: "It carries on, the other stages still run" }, { label: "It stalls, one broken link stops it all", correct: true }, { label: "Only the very first stage is affected" }] },
      { scenario: "Attackers research a target before striking.", ask: "How do you weaken their recon?", options: [{ label: "Keep a small public footprint", correct: true }, { label: "Post much more to confuse them" }, { label: "Recon can't be weakened" }] },
      { scenario: "You're about to post a photo at your school gates with your timetable in the caption.", ask: "Why think twice before sharing it?", options: [{ label: "Photos like this are safe and nobody reads them" }, { label: "It makes any fake message harder to send" }, { label: "It tells recon where and when to find you", correct: true }], why: { ask: "A photo isn't a message or a link, so why does it still count as a security risk?", options: [{ label: "Because it hands attackers recon they'd otherwise have to dig for", correct: true }, { label: "Because any photo at all is too risky to ever post anywhere online" }, { label: "Because photos can be clicked, just like a dodgy link in a message" }] } },
      { scenario: "A stranger online says you're clearly gifted and offers to make you famous if you share a few private details.", ask: "What's really going on?", options: [{ label: "A real talent scout, a lucky break for you to grab" }, { label: "A recruitment lure, flattery to lower your guard", correct: true }, { label: "A harmless compliment, nothing at all to worry about" }] },
      { scenario: "A video clip shows a famous streamer promising to double any money you send to a link.", ask: "What's the smart read?", options: [{ label: "If it's clearly on video, it absolutely must be true" }, { label: "Send a little money first just to test if it works" }, { label: "It's likely a faked video, nobody doubles your money", correct: true }] },
      { scenario: "A phishing link has stolen one of your passwords.", ask: "What still stops the break-in?", options: [{ label: "Two-step verification, plus a unique password", correct: true }, { label: "Simply reusing that same password everywhere" }, { label: "Nothing at all, it's already completely over" }] },
      { scenario: "You use the exact same password for your email and your game account.", ask: "Why is that risky at the access stage?", options: [{ label: "It makes both accounts much safer to use" }, { label: "One leak would open both doors at once", correct: true }, { label: "A reused password confuses the attackers" }], why: { ask: "Reusing a password doesn't make either account weaker on its own, so why is it risky at the access stage?", options: [{ label: "Because one stolen password now opens two doors, not one", correct: true }, { label: "Because game accounts, unlike email, get hacked far more often" }, { label: "Because reusing the same password is always slower to type" }] } },
      { scenario: "Friends get scam links 'from you' that you never sent.", ask: "What matters most?", options: [{ label: "Act fast to contain the spread", correct: true }, { label: "Ignore it, it's their problem now" }, { label: "Wait a few days to see if it stops" }] },
      { scenario: "You notice money gone from an account that you never spent.", ask: "Which stage is this, and what matters?", options: [{ label: "Recon, they're only researching you, so relax" }, { label: "A random glitch, so it's best to ignore it" }, { label: "Harvest, so act fast to limit the damage", correct: true }] },
      { scenario: "You want no single mistake to be fatal.", ask: "What is defence in depth?", options: [{ label: "Layers that catch each other when one fails", correct: true }, { label: "One single perfect password used for everything" }, { label: "Simply assuming you will never ever be fooled" }], why: { ask: "Why is stacking several weaker defences often safer than relying on one perfect one?", options: [{ label: "Because when one layer fails, the next one is there to catch you", correct: true }, { label: "Because having more passwords is always stronger, whatever they are" }, { label: "Because attackers always get bored and give up after just one try" }] } },
      { scenario: "A friend keeps one master password on a sticky note and uses it for everything.", ask: "What's the problem with that?", options: [{ label: "Nothing, it's a perfect example of defence in depth" }, { label: "A single point of failure, one slip opens it all", correct: true }, { label: "A sticky note actually makes a password much stronger" }] },
      { scenario: "An account gets hacked and is spreading to others.", ask: "What's the right first response?", options: [{ label: "Contain, tell a trusted adult, then recover", correct: true }, { label: "Fix it quietly, alone, and in total secret" }, { label: "Panic, and change absolutely nothing at all" }] },
      { scenario: "You've contained a hack, but a nagging voice says just keep it secret and sort it alone.", ask: "What's the right move now?", options: [{ label: "Keep it secret, you've already contained it alone" }, { label: "Do nothing more, and just hope it turns out fine" }, { label: "Tell a trusted adult, never handle it alone", correct: true }], why: { ask: "Why does a real incident response always include telling a trusted adult, even if you think you can fix it yourself?", options: [{ label: "Because an adult can help you recover and report it properly", correct: true }, { label: "Because adults are simply always better with computers than you" }, { label: "Because it's just a rule, and there's no real reason behind it" }] } },
    ],
  },

  debrief: {
    title: "The whole chain, broken.",
    lines: [
      "Seven skills, a coordinated campaign, and a test, and you commanded the whole thing without panic.",
      "You learned that attacks are chains you can break at any link, that defences work in layers, and that when it goes wrong you take command, calm and not alone.",
      "You read every stage, from recon to spread, stacked your layers, and turned a five-frequency assault into a checklist.",
    ],
    move:
      "This week, add one real layer: turn on two-step verification for your most important account, or make a backup of something you'd hate to lose. And agree your incident plan with a trusted adult, so if it ever goes wrong, you already know the first three moves.",
  },
};
