"use client";

import type { ModuleDefV2 } from "../shell/types";
import { BRAND } from "../shell/tokens";
import { ActionsFigure, BarSpot, CalendarFigure, CallBarFigure, CallFigure, ChannelFigure, InviteFigure, NewEventFigure, PreJoinFigure, RecapFigure, ReminderFigure, ShareFigure, SharingFigure, TeamsFigure } from "./m3Figures";
import { ACTIONS_DO, CALL_DO, CHAT_DO, DAYS, INVITES_DO, JOIN_DO } from "./m3Steps";

/* Deadlines in examples are the call's own, named with their dates. */
const BY = DAYS.name;

/* Module 3, v2: Meetings and messages, the Harlow Packaging visit.
 * Answering invitations and booking a meeting in Outlook's Calendar,
 * joining a Teams call the way the invite asks, running the call with
 * your own hands (talk, share one window, stop, raise your hand, leave),
 * choosing chat, email or a channel for each message, and writing up the
 * actions. Topics and good wording carry over from v1 (lessons/m3.tsx).
 * House rules: UK English, plain words, no em-dashes.
 *
 * Welcome facts, checked at source:
 *  - Essential digital skills standards: 2026, Department for Education,
 *    published 15 July 2026 (GOV.UK), Level 1, Communicating and
 *    collaborating: "Know how to join or start video calls and use basic
 *    features such as mute, camera on/off, and chat."
 *  - Microsoft FY24 Q1 earnings call, 24 October 2023 (microsoft.com,
 *    investor relations): Teams has "more than 320 million monthly active
 *    users". No later figure from Microsoft was found. */

const m3: ModuleDefV2 = {
  id: "m3",
  number: 3,
  part: 1,
  partLabel: "Part 1: Email",
  title: "Meetings and messages",

  welcome: {
    tag: "Answer invitations, book a meeting everyone can make, join a Teams call the right way, share one window, and send each message in the right place. All for real, in practice copies of Outlook and Teams.",
    hero: { open: ["teams"], caption: "A practice copy of Microsoft Teams on Windows 11. The people in its calls are actors in a script: nothing you say or share ever leaves." },
    primer: {
      term: "A meeting at work",
      what: "Most meetings now arrive as an invitation in your calendar and happen as a video call in Teams. You answer the invitation, join on time with your camera and microphone set the way you were asked, use a few buttons in the call, then send round what was agreed.",
      key: "Join",
      example: "A reminder pops up: Harlow Packaging visit in 14 minutes. You press Join, switch your microphone off, and press Join now.",
      returns: "You arrive on time, quietly, ready. In this module you do exactly that, then run the call yourself: talk, share the rota, stop, raise your hand, and leave at the end.",
    },
    outcomes: [
      "Accept, propose a new time or remove a meeting, depending on your calendar",
      "Book a meeting at the one time everyone is free, as a Teams meeting",
      "Join a call the way the invite asks, then talk, share one window, stop, raise your hand and leave",
      "Choose chat, email or a channel for each message, and write up a meeting's actions",
    ],
    tools: [
      { name: "Microsoft Teams", color: BRAND.teams, glyph: "chat", blurb: "Chat, team channels and video calls. You join and run the Harlow call here.", here: true },
      { name: "Outlook Calendar", color: BRAND.outlook, glyph: "mail", blurb: "Your meetings and invitations, in the same Outlook as your email." },
      { name: "Excel", color: BRAND.excel, glyph: "sheet", blurb: "The rota you share in the call, so Tom can see the delivery mornings." },
      { name: "Windows 11", color: BRAND.windows, glyph: "windows", blurb: "The one practice computer for the whole course. Reminders pop up above its clock." },
    ],
    why: "Meetings are where plans get made, and they go wrong in small ways: someone talks while muted, shares their inbox by mistake, joins late, or nobody writes down who said they'd do what. None of it is hard. It is a handful of buttons, used at the right moment, and a habit of writing things down. Do those well and you come across as someone who has been in offices for years.",
    whyPunch: "Join on time. Mute when asked. Share one window. Write down who does what.",
    clipping: {
      kicker: "From the government's standards",
      fact: "England's essential digital skills standards include video calls at Level 1.",
      detail: "Adults should know how to join or start video calls and use basic features such as mute, camera on/off, and chat.",
      source: "Essential digital skills standards: 2026, Department for Education, published 15 July 2026.",
    },
    now: {
      stat: "320 million",
      label: "people a month were using Microsoft Teams, Microsoft said in October 2023.",
      body: "Teams is the meeting and chat app on most office computers. The buttons you learn here, mute, camera, share and leave, are the same ones you will use in your first week of almost any office job, and other call apps have the same four.",
      source: "Microsoft FY24 first-quarter earnings call, 24 October 2023.",
    },
    jobs: ["Office administrator", "Receptionist", "Team secretary", "Customer service adviser", "Sales administrator", "Warehouse office clerk", "Accounts assistant"],
  },

  brief: {
    company: "Northfield Supplies",
    address: "Unit 2, Abbey Trade Park, Leicester LE4 5AA",
    you: "You are the new office administrator.",
    manager: { name: "Daniel Okafor", role: "Office Manager" },
    today: "Tom Hale from Harlow Packaging is meeting the team on Teams at 14:00 to set up weekly deliveries, and Daniel wants you there, because you'll be placing the orders. Before then there are invitations to answer and a meeting to book. Afterwards, the actions need sending round.",
    note: "Morning. Big day: Tom from Harlow is on Teams at two. Join muted, camera on, and have the rota open so we can show him our delivery mornings. I'll ask you to share it.",
    where: "Your desk PC",
    using: "Teams and Outlook on Windows 11",
  },

  glossary: [
    { term: "invitation", definition: "An email that asks you to a meeting. It has buttons to answer, and it holds the time in your calendar.", example: "Daniel's invitation to the Harlow Packaging visit at 14:00." },
    { term: "invite", definition: "To ask someone to a meeting, or the meeting request itself.", example: "Invite Sarah and Priya to the planning meeting." },
    { term: "Accept", definition: "Your answer when you're free and will go. The meeting goes in your calendar and the organiser is told.", example: "Accept the Harlow visit: you're free at 14:00." },
    { term: "Tentative", definition: "Your answer when you might go but are not sure yet.", example: "Tentative, until you know whether you're covering reception." },
    { term: "Propose new time", definition: "Your answer when you should be there but the time clashes: you offer a time you're free.", example: "Propose 16:00 for the walk-round instead of 11:30." },
    { term: "clash", definition: "Two things in your calendar at the same time.", example: "The walk-round and your induction are both at 11:30." },
    { term: "organiser", definition: "The person who booked the meeting and sent the invitations.", example: "Daniel is the organiser of the Harlow visit." },
    { term: "Scheduling Assistant", definition: "Shows everyone's busy times on one line, so you can see when they are all free.", example: "Only 15:00 to 15:30 is clear for you, Sarah and Priya." },
    { term: "reminder", definition: "A box that pops up above the clock before a meeting, with Join and Dismiss.", example: "Harlow Packaging visit, in 14 minutes." },
    { term: "Teams", definition: "Microsoft's app for chat, team channels and video calls.", example: "The Harlow call happens in Teams." },
    { term: "video call", definition: "A meeting over the internet where people can see and hear each other.", example: "Tom joins the Harlow visit by video call from his van." },
    { term: "mute", definition: "Turning your microphone off so nobody can hear you.", example: "Join muted, so the office noise doesn't interrupt." },
    { term: "microphone", definition: "The part of your computer or headset that picks up your voice.", example: "Click Mic to turn your microphone on before you talk." },
    { term: "share", definition: "Showing everyone in a call your screen or one window.", example: "Share the Excel window with the rota." },
    { term: "window", definition: "One program's box on the screen, such as Excel or Outlook.", example: "Share just the rota window, not your whole screen." },
    { term: "captions", definition: "What people say, written along the bottom of the call as they speak.", example: "Read the captions when Tom's sound is patchy." },
    { term: "channel", definition: "A place in a Teams team for one topic, that everyone in the team can read.", example: "The Deliveries channel." },
    { term: "chat", definition: "Short messages in Teams that pop up straight away, like texts.", example: "A quick question to Sarah about the printer." },
    { term: "status", definition: "The coloured dot on someone's picture in Teams saying whether they're free.", example: "Green is available, red is busy or in a call." },
    { term: "transcript", definition: "A written record of everything said in a meeting, made by Teams.", example: "The Recap of the Harlow call." },
    { term: "actions", definition: "The jobs people agreed to do in a meeting: who, what and by when.", example: `Sarah: clear bay C by ${BY.sarahBy}.` },
    { term: "Cc", definition: "Copies someone in on an email so they can see it, without it being for them.", example: "Daniel on Cc on the actions email." },
  ],

  lessons: [
    {
      id: "m3l1",
      title: "Calendar invites",
      short: "Invitations",
      minutes: 12,
      learn: [
        {
          h: "Here is a whole meeting invitation",
          body: ["When someone wants you at a meeting, Outlook sends you an invitation. It arrives in your Inbox like an email, and holds the time in your calendar, striped, until you answer.", "Every part is numbered. Notice your own day (8), drawn beside it, so you can see at a glance whether you're free."],
          figure: <InviteFigure />,
        },
        {
          h: "Check your day before you answer",
          body: ["Look at when it is (5), then at your day (8). If nothing else sits beside it, you're free, and Outlook says so under the time.", "Here, 14:00 is clear: your induction finishes at 12:30."],
          figure: <InviteFigure focus={["when", "day"]} />,
          tip: "Words like \"tomorrow\" in an email count from the day it was sent. The date on the invitation is the one that matters.",
        },
        {
          h: "Four ways to answer",
          body: ["Your answer (2, 3) goes back to the organiser and updates your calendar. Pick the one that's true."],
          figure: <InviteFigure focus={["answer", "propose"]} />,
          good: [
            { text: "Accept", note: "You're free and you'll be there. It goes in your calendar." },
            { text: "Tentative", note: "Maybe: you're waiting to find out. Change it once you know." },
            { text: "Decline", note: "You can't go, or you don't need to. It comes out of your calendar." },
            { text: "Propose new time", note: "You should be there, but the time clashes. Offer one that works." },
          ],
        },
        {
          h: "When it clashes, propose a new time",
          body: ["Here Sarah wants to show you round the warehouse at 11:30, but your health and safety induction is at the same time. The two blocks sit side by side, and the line under the time says Conflicts with.", "Sarah wants you there, so don't just decline. Press Propose new time and pick a time you're free."],
          figure: <InviteFigure clash focus={["day", "propose"]} />,
          bad: [{ text: "Accepting both and hoping for the best", note: "One of them gets let down, and nobody knew it was coming." }],
        },
        {
          h: "Your calendar",
          body: ["The Calendar button on the left of Outlook opens your calendar. Work week (2) shows Monday to Friday, with today picked out (4) and a red line at the time now (5).", "Solid blue blocks are meetings you've accepted (6). Striped ones are invitations you haven't answered yet (7). Two side by side are a clash (8)."],
          figure: <CalendarFigure />,
        },
        {
          h: "Booking a meeting yourself",
          body: ["Press New event (1 on the calendar). Give it a title (2), invite the people (4), and choose the day and time (5). For a video call, switch on Teams meeting (3).", "Then open the Scheduling Assistant (6): everyone's busy times sit on one line (7). Move your meeting (8) until the box goes green, then press Send (1)."],
          figure: <NewEventFigure />,
        },
        {
          h: "A clash shows red",
          body: ["Put the same meeting at 13:00 and the box turns red: Sarah is busy until 13:30. The line under the timeline says who, so you don't have to work it out.", "Click a clear spot on the timeline to move the meeting until the box is green."],
          figure: <NewEventFigure bad focus={["busy", "slot"]} />,
          tip: "With nobody invited, the button says Save: it's a reminder just for you. With people invited, it says Send.",
        },
        {
          h: "When a meeting is cancelled",
          body: ["If the organiser cancels, you get an email starting Canceled. The meeting stays in your calendar, crossed out, until you open the email and press Remove from calendar.", "Deleting the email alone leaves the meeting in your calendar, holding a time you could use."],
        },
      ],
      doIt: INVITES_DO,
      check: [
        {
          kind: "choice",
          q: "An invitation is for 14:00. Your calendar is clear then, and it's your job to be there. What do you press?",
          options: [
            { text: "Accept", correct: true, why: "You're free and you're needed. Accept puts it in your calendar and tells the organiser you're coming." },
            { text: "Tentative", why: "Tentative means maybe. You're free and it's your job, so there's nothing to be unsure about." },
            { text: "Propose new time", why: "There's no clash at 14:00, so there's no reason to ask for a different time." },
          ],
        },
        {
          kind: "choice",
          q: "In the Scheduling Assistant, Sarah's line has a blue bar from 12:30 to 13:30. What does it tell you?",
          options: [
            { text: "Sarah has accepted your invitation", why: "The bars show busy time, not answers. You haven't sent the invitation yet." },
            { text: "Sarah is busy from 12:30 to 13:30", correct: true, why: "A blue bar is busy. Book your meeting where every line is clear." },
            { text: "Sarah is free from 12:30 to 13:30", why: "It's the other way round: the bar is when she's already booked." },
          ],
        },
        {
          kind: "order",
          q: "Put these in order to book a meeting.",
          items: ["Open Calendar and press New event", "Type a title and invite the people", "Choose the day and the time", "Check the Scheduling Assistant is green", "Press Send"],
          why: "New event, title and people, the time, check everyone's free, then Send.",
        },
      ],
    },
    {
      id: "m3l2",
      title: "Joining a Teams or Zoom call",
      short: "Joining a call",
      minutes: 9,
      learn: [
        {
          h: "Here is the screen before a Teams call",
          body: ["When you press Join, Teams doesn't put you straight into the meeting. First it shows this screen, so you can choose how you go in.", "Every part is numbered. Nobody in the meeting can see or hear you yet."],
          figure: <PreJoinFigure camera={false} mic />,
        },
        {
          h: "How you get here: Join",
          body: ["Fifteen minutes before a meeting, a reminder pops up above the clock (1). A Teams meeting has a Join button on it (2).", "The same Join button is on the meeting in your calendar, on the invitation, and in Teams' own Calendar. Press it a minute or two before the start."],
          figure: <ReminderFigure />,
          tip: "Dismissed the reminder by mistake? Open the meeting in your calendar and press Join there.",
        },
        {
          h: "Camera and microphone, before you go in",
          body: ["Teams starts with your microphone on and your camera off. Set both before you press Join now.", "Many offices ask you to join muted, so the noise around you doesn't interrupt. Read the invitation: it may say whether cameras should be on. Your picture (2) shows what they'll see."],
          figure: <PreJoinFigure focus={["preview", "camera", "mic"]} />,
        },
        {
          h: "Sound through your computer, then Join now",
          body: ["Leave Computer audio (5) chosen: you'll hear the meeting through your computer or headset. Don't use audio (7) is only for when you're already in the room.", "Then press Join now (8). You go in with your camera and microphone set the way you chose."],
          figure: <PreJoinFigure focus={["audio", "noaudio", "join"]} />,
        },
        {
          h: "Zoom and other call apps work the same way",
          body: ["Customers and suppliers sometimes send a Zoom or Google Meet link instead of Teams. The words and colours are different, but every call app has the same four controls: a microphone button, a camera button, a share button, and a red button to leave.", "Zoom asks about sound after you join: choose to join with your computer's audio, or nobody will hear you."],
          good: [{ text: "Microphone: mute and unmute" }, { text: "Camera: on and off" }, { text: "Share: show one window" }, { text: "The red button: leave" }],
        },
        {
          h: "Once you're in",
          body: ["Say hello in the meeting chat if the call's busy, and press People to see who has joined. If nobody can hear you, check your microphone isn't muted, then your headset. Leaving and joining again fixes most problems."],
          good: [{ text: "Sorry, my sound wasn't working. I've rejoined.", note: "One line in the meeting chat is enough." }],
        },
      ],
      doIt: JOIN_DO,
      check: [
        {
          kind: "choice",
          q: "Daniel's invitation says \"please join on mute\". When do you switch your microphone off?",
          options: [
            { text: "Before you press Join now", correct: true, why: "The screen before the call is where you set it, so you go in muted from the first second." },
            { text: "Once everyone has said hello", why: "By then the noise around you has already interrupted the start." },
            { text: "Only if someone asks you to", why: "Daniel already asked, in the invitation. Do it before you join." },
          ],
        },
        {
          kind: "choice",
          q: "A reminder says your meeting starts in 14 minutes. What do you do?",
          options: [
            { text: "Dismiss it and join an hour later", why: "You'd miss most of the meeting." },
            { text: "Press Join to open the setup screen and get ready, then press Join now a minute or two before it starts", correct: true, why: "Join opens the setup screen, where you sort out your camera and sound. Join now takes you into the call, just as it begins." },
            { text: "Go into the call now and wait 14 minutes there", why: "You'd sit in an empty call for 14 minutes. Press Join to get ready on the setup screen, then press Join now a minute or two before it starts." },
          ],
        },
        {
          kind: "choice",
          q: "You join a supplier's Zoom call. A box asks how you'll hear the meeting. What do you choose?",
          options: [
            { text: "Close the box and carry on", why: "Without audio you can't hear them, and they can't hear you." },
            { text: "Join with your computer's audio", correct: true, why: "That connects your computer's sound or headset, so you can hear and be heard." },
            { text: "Leave and join again later", why: "There's nothing wrong: answer the box and you're in." },
          ],
        },
      ],
    },
    {
      id: "m3l3",
      title: "Mute, camera and sharing your screen",
      short: "In the call",
      minutes: 11,
      learn: [
        {
          h: "Here is a Teams call",
          body: ["This is what a call looks like once you're in. The controls along the top (1) do everything you'll need, and Leave (2) sits at the end of them.", "Every part is numbered. Here you're muted, with your camera on, and Daniel is talking."],
          figure: <CallFigure />,
        },
        {
          h: "The controls, one by one",
          body: ["These are the buttons along the top of the call. You'll use Mic (6), Camera (5) and Share (7) the most.", "The names sit under each button in Teams too, so you never have to guess."],
          figure: <CallBarFigure />,
        },
        {
          h: "Mute when you're not talking",
          body: ["Click Mic (6) to mute or unmute. A line through it means nobody can hear you.", "Your own picture, at the bottom right of the call, shows a crossed-out microphone too. Glance at it before you speak: talking while muted is the most common slip in any call, and Teams pops up \"Your microphone is muted\" when it hears you."],
          figure: <CallBarFigure focus={["mic"]} />,
          tip: "Mute whenever you're not talking. Keyboards, coffee cups and lorries outside are louder than you think.",
        },
        {
          h: "Who's talking, and what they said",
          body: ["A coloured outline goes round whoever is talking (3). Live captions (4) write their words along the bottom, which helps when someone's sound is poor. Turn them on or off under More, at the top.", "Your own picture (5) shows what the others see. Camera, at the top, turns it on or off. With it off, people see your initials."],
          figure: <CallFigure focus={["speaker", "captions", "you"]} />,
        },
        {
          h: "Share one window, not your whole screen",
          body: ["Press Share (7 on the controls). Screen (2) shows everything on your screen, including your email. A window (3) shows only that window.", "Pick the one window people need to see, like the rota in Excel. Your inbox (4) is never one of them."],
          figure: <ShareFigure />,
          tip: "Before a call where you'll share, close anything private. Then a slip can't show it.",
        },
        {
          h: "While you share",
          body: ["A red border (3) goes round exactly what everyone can see. Check it's the window you meant. The meeting shrinks to a small window (4), and a bar sits at the top of your screen (1).", "When you've finished, press Stop sharing (2) on that bar."],
          figure: <SharingFigure />,
        },
        {
          h: "Raise, chat and leave",
          body: ["Raise (3) puts up your hand when you'd like to speak, so you don't talk over anyone. Wait for the person running the meeting to say go ahead, then unmute and talk.", "Leave (8) takes you out of the call. Leave when the meeting ends, not halfway through: if you have to go early, say so in the chat first."],
          figure: <CallBarFigure hand focus={["raise", "chat", "leave"]} />,
        },
      ],
      doIt: CALL_DO,
      check: [
        {
          kind: "spot",
          q: "Someone starts drilling in the next room during a call. Which button do you press?",
          picture: (p) => <BarSpot {...p} />,
          spots: [
            { id: "chat", label: "Chat", why: "Chat is for typing. They'd still hear the drill. Try another." },
            { id: "raise", label: "Raise", why: "That asks to speak. Try another." },
            { id: "camera", label: "Camera", why: "The camera has nothing to do with noise. Try another." },
            { id: "mic", label: "Mic", correct: true, why: "Muted, nobody hears the drill. Unmute when you need to speak." },
            { id: "share", label: "Share", why: "Share shows your screen. Try another." },
          ],
        },
        {
          kind: "choice",
          q: "Daniel wants to see the rota. Your email is open in Outlook too. What do you share?",
          options: [
            { text: "Just the Excel window with the rota", correct: true, why: "Only the rota shows. Your email stays private." },
            { text: "Your whole screen, so he sees it all", why: "Your whole screen shows every window, your email included." },
            { text: "The Outlook window, to be safe", why: "That's the one window he must not see." },
          ],
        },
        {
          kind: "order",
          q: "Put these in order for asking a question in a call.",
          items: ["Press Raise", "Wait for \"go ahead\"", "Click Mic to unmute", "Ask your question", "Mute again"],
          why: "Hand up, wait to be asked, unmute, speak, then mute again.",
        },
      ],
    },
    {
      id: "m3l4",
      title: "Chat or email: which one?",
      short: "Chat or email",
      minutes: 9,
      learn: [
        {
          h: "Here is Teams, open on a chat",
          body: ["Teams is where most offices chat. It's quicker than email: messages pop up straight away, like texts.", "Every part is numbered. This is a quick question to Sarah, and her answer."],
          figure: <TeamsFigure />,
        },
        {
          h: "Chat is for quick things",
          body: ["Use chat for things that are quick and don't need keeping: a yes-or-no question, \"running late\", \"thanks, got it\".", "Type it in the box (6) and press Enter. It appears in the conversation (5) at once. To start a chat with someone new, press New message (2)."],
          figure: <TeamsFigure focus={["messages", "box", "new"]} />,
          good: [{ text: "Is the warehouse printer working again?" }, { text: "Running 5 minutes late, sorry." }, { text: "Thanks, got it!" }],
        },
        {
          h: "Email is for anything that needs a record",
          body: ["Use email for anything people may need to find again: money, files, decisions, complaints, and the actions from a meeting.", "An email has a subject people can search for, it can carry a file, and it stays in everyone's inbox as a record."],
          good: [{ text: "Invoice HP-2291: credit note for 2 pallets", note: "Money, and a record both companies keep." }],
        },
        {
          h: "Outside the company? Email.",
          body: ["Customers and suppliers usually aren't in your company's Teams. Email them.", "Anything with a price, an order or a promise in it goes by email too, so both sides have it in writing."],
          bad: [{ text: "Trying to find the supplier in Teams to ask about an invoice." }],
        },
        {
          h: "A channel is for the whole team",
          body: ["A channel (2) is a place in a team for one topic, like Deliveries. Everyone in the team can read every post (3). Use it for news the whole team needs: press Start a post (6).", "Never put anything private in a channel. A dentist appointment, your pay or a worry about a colleague goes to the one person who needs it, in a one-to-one chat or an email."],
          figure: <ChannelFigure />,
        },
        {
          h: "Is now a good time? The status dot",
          body: ["The dot on someone's picture (4) says if now's a good time. Green: available. Red: busy, or in a call. Yellow: away from their desk.", "Bold chats with a number (3) have messages you haven't read. You can set your own status by clicking your picture at the top right."],
          figure: <TeamsFigure focus={["status", "list"]} />,
          tip: "Red dot? Send the chat anyway if it's quick, but don't expect an answer until they're free.",
        },
      ],
      doIt: CHAT_DO,
      check: [
        {
          kind: "choice",
          q: "You need to tell Emma you're 5 minutes late for your 11:30 with her. How?",
          options: [
            { text: "An email to Emma", why: "She may not open an email before 11:30, and nobody needs a record of it." },
            { text: "A Teams chat to Emma", correct: true, why: "Quick, and it pops up for her straight away." },
            { text: "A post in the General channel", why: "The whole company would read it. It's just for Emma." },
          ],
        },
        {
          kind: "choice",
          q: "Which of these should go by email?",
          options: [
            { text: "A price quote for a customer", correct: true, why: "A customer is outside the company, and a price needs to be in writing for both sides." },
            { text: "\"Is the printer fixed yet?\"", why: "A quick question with a one-word answer: chat." },
            { text: "\"Thanks, got it!\"", why: "A quick thank-you: chat. An email just fills an inbox." },
          ],
        },
        {
          kind: "choice",
          q: "Where should \"Harlow's van now comes on Thursday mornings\" go?",
          options: [
            { text: "The Deliveries channel", correct: true, why: "News the whole team needs, in the channel where they look for deliveries." },
            { text: "A chat to Sarah only", why: "Everyone in the warehouse needs it, not just Sarah." },
            { text: "An email to Tom at Harlow", why: "Tom already knows: he's sending the van." },
          ],
        },
      ],
    },
    {
      id: "m3l5",
      title: "Writing down the actions",
      short: "The actions",
      minutes: 10,
      learn: [
        {
          h: "Here is an email with a meeting's actions",
          body: ["After a meeting, someone sends round what was agreed. Often that's the person asked to, which today is you.", "Every part is numbered. The heart of it is a short list: who (4), what (5) and by when (6)."],
          figure: <ActionsFigure />,
        },
        {
          h: "Where the actions come from",
          body: ["Actions are said out loud in the call. Note them as they're agreed. After a Teams call, the meeting's chat (1) has a Recap (2): the transcript of who said what (3).", "Read it for anyone saying they'll do something, and by when (4)."],
          figure: <RecapFigure />,
        },
        {
          h: "Listen for three things",
          body: ["Every action has three parts. Who (4) is doing it, what (5) they're doing, and by when (6).", "If one of the three is missing, it isn't an action yet. Ask, there and then: \"Who's taking that? By when?\""],
          figure: <ActionsFigure focus={["who", "what", "when"]} />,
        },
        {
          h: "One name per action, and a real date",
          body: ["Put one person's name on each action. \"We\" or \"someone\" means nobody does it. Your own actions go in too, with your name or \"Me\".", "Give each action the day that was said. \"Soon\" and \"next week\" mean different things to different people."],
          good: [{ text: `Sarah: clear bay C by ${BY.sarahBy}` }, { text: `Me: update the delivery rota by ${BY.tomorrow}` }],
          bad: [{ text: "Someone to sort bay C" }, { text: "We need to do the payments soon" }],
        },
        {
          h: "Send it by email, the same day",
          body: ["Send it to everyone with an action (1), the same day, while it's fresh. Others from the meeting can go on Cc. Name the meeting in the subject (2), so anyone can find it later.", "It's a record, so it goes by email, not chat. Then put your own action in your calendar, so it gets done."],
          figure: <ActionsFigure focus={["to", "subject", "opening"]} />,
          tip: "Keep it short: one opening line, the list, and thanks. No need to write up everything that was said.",
        },
      ],
      doIt: ACTIONS_DO,
      check: [
        {
          kind: "choice",
          q: "Which action is written well?",
          options: [
            { text: "Someone to chase Harlow at some point", why: "No name and no date: it's likely nobody does it." },
            { text: `Priya: set Harlow up on the payment system by ${BY.priyaBy}`, correct: true, why: "Who, what and by when, all in one line." },
            { text: "We should look into payments soon", why: "\"We\" and \"soon\" leave it to nobody, and to no particular day." },
          ],
        },
        {
          kind: "choice",
          q: "Who should the actions email go to?",
          options: [
            { text: "Only your manager", why: "Your manager might like a copy, but the people doing the work need it most." },
            { text: "Everyone in the company", why: "Only the people with actions need it. Others from the meeting can go on Cc." },
            { text: "Everyone who has an action", correct: true, why: "Each of them gets their action in writing. Others can go on Cc." },
          ],
        },
        {
          kind: "order",
          q: "Put these in order after a meeting.",
          items: ["Read the Recap for who, what and by when", "Email the actions to everyone with one", "Put your own action in your calendar", "Tell the organiser it's done"],
          why: "Find the actions, send them round, make sure yours gets done, then close the loop.",
        },
      ],
    },
  ],

  cheatsheet: {
    title: "Meetings and messages: the quick guide",
    blurb: "Everything from this module on one page. You do not need to memorise any of it: open this whenever you are not sure, then close it and carry on.",
    sample: {
      title: "A Teams call, with its controls named",
      caption: "The numbers here are the ones the cards below point to. Tap a row under the picture to light that part up.",
      picture: <CallBarFigure />,
    },
    groups: [
      {
        heading: "Invitations and your calendar",
        entries: [
          { code: "Accept", what: "You're free and you'll go. It goes in your calendar and the organiser is told.", example: "Harlow Packaging visit, 14:00: Accept." },
          { code: "Propose new time", what: "It clashes, but you should be there: offer a time you're free.", example: "Walk-round at 11:30 clashes: propose 16:00." },
          { code: "New event", what: "Book a meeting: title, people, time, Teams meeting, then Send. Nobody invited? Save.", example: "Harlow deliveries planning, 15:00 to 15:30." },
          { code: "Scheduling Assistant", what: "Everyone's busy times on one line. Green box: everyone's free.", example: "Only 15:00 is clear for all three." },
          { code: "Remove from calendar", what: "On a cancelled meeting's email. Deleting the email alone leaves it in your calendar.", example: "Canceled: Fire marshal briefing." },
        ],
      },
      {
        heading: "In a call",
        entries: [
          { code: "Join", what: "On the reminder, the invitation or the meeting in your calendar. A minute or two early.", example: "Reminder: in 14 minutes. Join." },
          { code: "Mic", what: "Mute and unmute (Ctrl + Shift + M in Teams). Check it before you talk.", example: "Muted? Click Mic, then speak." },
          { code: "Camera", what: "On or off, as the invitation asks.", example: "Camera on, microphone muted." },
          { code: "Share", what: "Choose one window under Window, never Screen. Stop sharing when done.", example: "Rota 2026 - Excel." },
          { code: "Raise", what: "Put your hand up to speak. Wait for go ahead.", example: "Raise, then unmute and ask." },
          { code: "Leave", what: "The red button, top right, when the meeting ends.", example: "\"Thanks all\", then Leave." },
        ],
      },
      {
        heading: "Which way to send it",
        entries: [
          { code: "Chat", what: "Quick, and nobody needs it later. One person or a small group.", example: "Is the printer fixed?" },
          { code: "Email", what: "Money, files, decisions, other companies, meeting actions.", example: "Invoice HP-2291: credit note." },
          { code: "Channel", what: "News the whole team needs. Never anything private.", example: "Harlow's van: Thursdays by 9am." },
          { code: "Actions", what: "Who, what, by when, one line each, by email the same day.", example: `Sarah: clear bay C by ${BY.sarahBy}.` },
        ],
      },
    ],
  },

  takeaway: "Check your calendar before you answer, join on time the way you're asked, share one window, and send each message where it belongs.",
  outcomes: [
    "Answer invitations by checking your calendar first, and book meetings everyone can make",
    "Join a Teams call muted or on camera as asked, and on time",
    "Talk, share one window, stop sharing, raise your hand and leave at the end",
    "Pick chat, email or a channel for each message, and send a meeting's actions round",
  ],
  next: { id: "m4", title: "What a spreadsheet is", blurb: "Meet Excel: rows, columns and cells, and find your way round a real sheet." },
};

export default m3;
