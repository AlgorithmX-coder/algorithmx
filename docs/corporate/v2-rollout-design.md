# Corporate courses v2: rollout design for the other 20 modules

Owner approved both showpieces on 2026-12-04 with one condition: the rollout must be built to the same standard. This document is that standard. Builders build from it and do not invent. Read `v2-showpiece-spec.md` first: its design rule, its "what already exists" list and its ground rules for builders all still apply and are not repeated here.

## 1. What does not change

- The writing. Every word of course content comes from the existing manifests and desk files. No new people, firms, figures, questions or verdicts. If a design below seems to need new wording, stop and report it; do not write it.
- The marking. Rules, rubrics, scripted replies, pass marks and the final-assessment draw are reused from `app/ai-cleared/engine` and `app/ai-fluent/engine` as they are.
- Learn, then Practise, then Prove, in the same order, with the same number of items.
- The live courses, until a whole course has passed review (section 7).

## 2. The standard (every module is checked against this list)

1. The left screen shows only what the real software shows. No course label, tint, badge, tick, score or instruction inside an app.
2. Everything the course says is in the coach: task, verdict, firm rules, answer buttons that have no real-world control, Back and Next.
3. Where the real software has a control for the decision (Report, Send, Deny, New chat, Unhide), the learner uses that control. Where it has none (for example "Ask first"), the answer buttons are in the coach.
4. Looking closer works as it does for real: hover a sender for the contact card, hover a link for the address, open the attachment, click the citation, select the text.
5. App wording, icons, colours and layout come from the reference captures in `C:/Users/Asad Jalal/code/corp-v2-refs/` or from a new capture of the real app. Anything not backed by a capture goes in the builder's report as a guess.
6. A surface built once is reused. Do not make a second Outlook, phone or tool.
7. Fits 1440x900 and 1366x768 with no page scroll bar and nothing clipped.
8. Played through in a browser from first screen to result, and the screenshots looked at next to the references, before it is reported as done.
9. UK English, no em-dashes, plain words in all course wording.

## 3. Surfaces: built once, used by many modules

Already built (showpieces): the four AI tools, Edge frame, PDF viewer tab, Excel web sheet tab (read-only), Windows 11 desktop and taskbar, Outlook reading view, Teams chat, iPhone Messages.

To add. Each is an extension of the folder that owns it, in the same style. Before building any Microsoft surface, look in `app/desk-ready/v2/win11/` for one that already exists and copy its look.

| Id | Surface | Needed by |
|---|---|---|
| T1 | AI tools: consumer-free and consumer-paid tiers checked by eye, settings dialog (data controls, temporary chat), account menu | Cleared M1, M3, M5 |
| T2 | AI tools: reply with numbered citations that open the source in a new browser tab; web-search mode | Cleared M4, Fluent M7 |
| T3 | AI tools: clickable sentences in a reply (hover highlight only, as a text selection would look) | Fluent M6, M8, M9 |
| T4 | ChatGPT phone app on the iPhone (chat, camera attach) | Cleared M3, M5 |
| O1 | Outlook compose window: To, Cc, Bcc, autocomplete, the real external-recipient tip, attachment chips, Send | Cyber M5, M8, Cleared M3 |
| O2 | Outlook with Copilot: Draft with Copilot and the Copilot pane | Fluent M5, M9 |
| W1 | Word for Windows with the Copilot pane | Fluent M4, M9 |
| X1 | Excel for Windows with the Copilot pane; sheet tabs with Unhide | Fluent M6, M9, Cyber M5 |
| M1 | Teams meeting recap (transcript, AI notes, Copilot) | Fluent M8 |
| M2 | Teams call window: video tiles, participant list, live captions | Cyber M7, Cleared M5 |
| P1 | iPhone lock screen with notifications; Microsoft Authenticator prompt; passkey prompt | Cyber M3 |
| P2 | iPhone incoming call and in-call screen with live captions; WhatsApp chat | Cyber M1, M3, M7, M8 |
| B1 | Browser pages: Microsoft sign-in page (real and fake address), "browser out of date" pop-up, download bar, extension pop-up | Cyber M4, M8, Cleared M3, M5 |
| B2 | SharePoint/OneDrive share dialog (link settings, expiry) | Cyber M5 |
| B3 | PDF viewer with selectable text | Cyber M5, M6, Cleared M4 |
| B4 | The firm's finance system, a plain believable web app (supplier record, purchase orders, payment run). It copies no real product, so it carries no vendor logo. | Cyber M6 |
| D1 | Windows 11 extras: notification toast, Windows Update restart reminder, VPN icon in the tray, the firm's software app, company directory | Cyber M4, M6 |

Non-Copilot firms. Word, Excel, Outlook and Teams have a Copilot pane only when the learner's tool is Copilot. For ChatGPT, Claude and Gemini the learner works the way they really would: the document is open in its Office app, and their tool is open in Edge with the same file attached. They switch with the taskbar. Same content, same marking.

Physical scenes (café table, reception door, train) are not software. They stay as drawn scenes in the existing art style, shown full size in the screen area. Do not redraw them.

## 4. Learn and Prove

Learn. The complaint is repetitive tap-to-open. Two changes only:

- `cards`, `reveal` and `tiles` show all their content at once. No tapping to open. At most four items on a screen; more than four splits into two screens.
- A learn screen that is about something visible in software shows that software on the left at full size with the coach carrying the words: `toggles`, `sources`, `injection`, `beforeAfter`, `compare`, and any `cards` screen whose manifest entry has a `sim`. Before and after are two chats in the same tool, switched from the coach.

Everything else (`intro`, `timeline`, `contact`, plain cards) is a calm reading page in the v2 look, full width, no fake software.

Prove. Phase 1 keeps every question, option and pass mark exactly as written, presented in the v2 frame. A question with a `sim` shows the tool at full size. Redesigning Prove into hands-on tasks needs new assessment content and is an owner decision (section 8); do not start it.

## 5. Module designs

Each practice keeps its items, order, answers and verdict wording from the manifest named in the inventory. "Coach" means the coach strip.

### Cyber Awareness (same content on every desk)

**M1 The Human Firewall, `moments`.** The seven moments of the morning arrive one at a time where they would arrive: the emails in Outlook, the Teams messages in Teams, the fake IT call as an incoming iPhone call (P2), the courier as the drawn reception scene. The learner looks behind each as in the inbox showpiece. Coach: "Something is off" or "This one is fine", then the five pressure buttons as chips for the three flagged ones.

**M3 Passwords, MFA and Access, `phone`.** The iPhone moves to the centre at large size with the desktop behind it. Each of the seven moments shows the lock screen at its time, then the notification (P1). Coach carries the line about what the learner was doing at that moment. Approve and Deny are the real Authenticator buttons; Report is a coach button because the real step is telling IT. Prompt bombing is five real prompts arriving in a row. The WhatsApp message opens in WhatsApp (P2); the colleague's request opens in Teams on the desktop.

**M4 Malware, Devices and Working Remotely, `scene`.** Café: the drawn scene, full size, four spots as now. Laptop: the real Windows 11 desktop (D1, B1) with the six things in place: the fake update pop-up in Edge, the PDF tool in the download bar, the colleague's chat in Teams, the firm's software app offering an update, the restart reminder postponed 21 days, the VPN icon in the tray. No numbered spots: the learner clicks the thing itself. Coach: "Needs fixing" or "Fine as it is", then the manifest verdict.

**M5 Data Handling, `outbox`.** Seven items waiting to go. The five emails are Outlook compose windows (O1); the wrong Sam is in the To line with the real external tip, the forty clients are in To. The spreadsheet opens in Excel, where the hidden tab is found with the real Unhide (X1). The two shares are the real share dialog (B2). The redacted PDF opens in the viewer, where selecting over a black box shows the text is still there (B3). The learner either presses the real Send or Share, or clicks the wrong line on the screen to fix it. Verdict in the coach.

**M6 Invoice Fraud and BEC, `payments`.** The requests are emails in Outlook and one text on the iPhone. Each check is done where it is really done: purchase order and supplier record in the finance system tab (B4), the address letter by letter on the Outlook contact card, the company directory (D1), calling the number on file from the iPhone. The invoice and the change-of-bank letter open as PDFs. Coach: Pay, Hold and verify, or Report, plus the running totals.

**M7 AI-Powered Scams and Deepfakes, `calls`.** Voice calls ring on the iPhone (P2). Video calls ring in Teams (M2) and use the existing drawn caller pictures in the video tiles. What the caller says appears as live captions on the call. The learner's reply choices are in the coach; the call branches as now. No audio is added.

**M8 Report It, `reports`.** Each incident opens on what happened: the fake sign-in page in Edge with its wrong address (B1), the sent email to the wrong Sam in Outlook Sent Items, the call in the iPhone's recent calls, the train as a drawn scene. Step 1, who to tell and how: the learner picks the real channel (call on the iPhone, Teams chat, email). Step 2, the details: chips in the coach, and each chosen chip writes its line into the real message. Step 3, what to do while waiting: coach. The learner presses the real Send. Model report, timeline and cost of silence: coach. The course outro stays a reading page.

### AI Cleared (finance, legal, HR and general desks)

**M1 What happens to what you type.** `toggles`: the learner's own tool with its real settings open (T1). Use each tool's real setting names; verify them from the vendor's help pages and list anything unverified. `sort`: the six tool windows at full size, one per screen; the learner finds the tier from what the screen shows (account row, badge, Upgrade button). Answer in the coach. The two Prove questions with a `sim` show the tool at full size.

**M3 Your firm's approved tools, `situations`.** Each of the ten situations is shown where it happens, with the manifest's one line in the coach and Fine, Ask first, Not here as coach buttons.
- Tools at full size in the stated tier for 1, 2, 3, 6, 7, 10.
- 4: the ChatGPT phone app with the camera (T4).
- 5: the extension pop-up over the case system page (B1). Today this wrongly shows a ChatGPT window.
- 8: a plain supplier portal page with its own assistant. Today this wrongly shows Gemini.
- 9: Outlook forward with the personal Gmail address in To (O1).

**M4 Trust but verify.** Learn `sources`: the tool with numbered citations; clicking one opens the source in a new tab (T2). Learn `injection`: the tool tab and the supplier PDF tab; selecting the text in the PDF shows the hidden line (B3). Practice `inspect`: the paste-test pattern. Tool tab plus document tab; the learner sends the summarise prompt, then clicks the planted paragraph in the document tab, then sends the sources prompt and opens each citation. The invented one opens a tab that finds no such page. Marking it is a coach button.

**M5 Shadow AI and when to ask, `triage`.** Each of the six incidents is shown where it happened: the extension in Edge's extensions menu, the Copilot draft, the note-taker as a participant in a Teams call (M2), the total in personal ChatGPT, the phone app (T4), the FAQ in a free tool. The three answers are coach buttons. Final assessment as section 4.

### AI Fluent (finance and general for M1 to M3; nine desks for M4 to M9)

For all `loop` practices the rubric feedback that is drawn beside the chat today moves into the coach. The chat stays clean. The playbook save stays the course's own page.

**M1, M2, M3.** The learner's tool at full size with the material attached and also open in its own tab or app. M1: weak prompt, then improved twice in the same chat. M2: three fresh chats using the real New chat. M3: one kept conversation.

**M4 Summarise.** Word with the Copilot pane (W1), the desk's document open.

**M5 Draft.** Outlook with the desk's thread open and Draft with Copilot (O2).

**M6 Analyse.** `spot`: the reply in the tool, the sheet in Excel; the learner clicks the invented sentence (T3). `loop`: Excel with the Copilot pane (X1).

**M7 Research.** Web mode on; replies carry numbered citations that open (T2). Sources practice as Cleared M4.

**M8 Verify and automate.** Teams meeting recap with Copilot (M1), template run twice in fresh chats. `spot`: recap against the transcript, both in Teams (T3).

**M9 Your real task.** Finance in Excel, general in Outlook, the other seven desks in Word. `spot` as M6. Final assessment as section 4.

## 6. How v2 plugs in

- A new player, `app/corporate-v2/player/`, reads the same manifests and desk files and renders Learn, Practise and Prove inside `Workstation`. One component per practice kind. `ClearedPlayer.tsx` is not edited.
- Progress, resume, scoring and completion go through the same calls the current player makes, so a learner's record means the same thing.
- The learner's tool: phase 1 reads the picker's stored choice. The firm-level `tool` setting is the default when present. Storing the choice on the learner's record is a separate small pull request with its own migration (section 8).
- New dev previews mirror the old ones: `/dev/corporate-v2/cyber-awareness?m=N`, `/dev/corporate-v2/ai-cleared?m=N&tool=&track=`, `/dev/corporate-v2/ai-fluent?m=N&tool=&track=`.

## 7. Build order and review

One concern, one pull request. Order: surfaces a batch needs, then its modules.

1. **Cyber Awareness M1, M3 to M8** (seven modules, one desk). Biggest gap today and no tool or desk variations. Surfaces P1, P2, O1, X1 (Unhide only), B1 to B4, D1, M2.
2. **AI Cleared M1, M3, M4, M5** (four modules, four desks). Surfaces T1, T2, T4.
3. **AI Fluent M1 to M9** (nine modules, up to nine desks). Surfaces T3, W1, X1, O2, M1.

For every module the builder reports: screenshots of every screen at 1440x900 and the practice at 1366x768, on at least two tools where a tool is involved and two desks where desks differ; a played-through result screen; the list of guesses. The lead then looks at every screenshot against the references and the standard in section 2 before the owner is shown anything. A module that fails any line goes back.

A course goes live only when all its modules have passed and the owner has seen it. Going live is switching that course's routes to the v2 player in one pull request.

## 8. Decisions that are the owner's

- **Prove.** Keep multiple choice (phase 1), or replace with hands-on tasks on the real screens. The second needs new assessment content written and approved.
- **Storing each learner's tool** on their record, so the choice follows them across devices. Small migration.
- **Guesses still in the four tools:** work Copilot, signed-in ChatGPT and Gemini, Claude with a reply. Signed-in screenshots from the owner remove them.
- **Real logos** on the new Microsoft and Apple surfaces follow the owner's earlier ruling for the AI tools.
