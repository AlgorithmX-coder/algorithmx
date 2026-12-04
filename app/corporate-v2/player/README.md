# Corporate v2 course player

The player every v2 module runs in (rollout design, section 6). It reads the same manifest objects as the live player (`app/ai-cleared/engine/types.ts`, `app/cyber-awareness/manifests/*`, the Cleared and Fluent manifests) and renders a whole module inside the approved `Workstation` shell (`app/corporate-v2/shell/Workstation.tsx`): the real software on the left, every word the course says in the coach strip on the right.

`app/ai-cleared/engine/ClearedPlayer.tsx` is not edited. Where this player needs one of its helpers that is not exported, the helper is copied here with a comment naming the source line.

Dev preview: `/dev/corporate-v2/cyber-awareness?m=1..8` (also `&track=`, `&done=all`, `&phase=practise|prove`). Mirrors `/dev/cyber-awareness`.

## Files

| File | What it is |
|---|---|
| `Player.tsx` | The player. Props: `V2PlayerProps` (same as the live player's, plus `firmTool`, `exitHref`, `pickerHref`). |
| `screens.ts` | The screen list, splitting, the live player's screen numbers, `cardsFor` and `practiseSub` (copied). |
| `prove.ts` | `drawFinal`, `shuffleChoices`, `shuffle` (copied), the draw, the marking. |
| `progress.ts` | The progress and attempt calls (see below). |
| `toolChoice.ts`, `tool.ts` | The learner's tool (see below). |
| `learn/Learn.tsx` | Learn screens as calm reading pages. |
| `learn/Placeholders.tsx` | Named placeholders for software-shaped Learn screens. |
| `practice/types.ts` | The practice contract (`PracticeProps`). |
| `practice/registry.tsx` | Practice kind to component. |
| `practice/Placeholder.tsx` | The labelled stand-in for an unbuilt practice. |
| `practice/InboxAdapter.tsx` | Cyber Awareness M2's inbox on the approved showpiece. |
| `player.css` | Prefix `cvp-`, in the look of `shell/v2.css`. |
| `player.test.ts` | Screen order, splitting, screen numbers, prove, tool, registry. |

## Screens

Same order as the live player: every Learn screen, each practice, every Prove item, the result. Two differences:

- `cards`, `reveal` and `tiles` show everything at once (nothing to tap open), at most four items to a screen. More than four splits into balanced parts (five is three then two). A `cards` screen also splits when its words run past what one screen holds at 1366x768 (`CARD_BUDGET` in `screens.ts`, measured on every Cyber Awareness cards screen). The lead shows on the first part; the closing `note` goes in the coach on the last part.
- A practice is one screen here whatever its kind; the practice component runs its own steps inside it.

The manifests' headings still say "Tap each". With every card open that sentence is wrong, so it is dropped (`withoutTapLine`); nothing is written in its place.

Learn kinds:

- Reading pages (`learn/Learn.tsx`): `intro`, `cards`, `reveal`, `tiles`, `timeline`, `contact`. Full width in the screen area; the coach carries the module, the three phases and Back / Next. The `tiles` quick check is asked in the coach (it has no real-world control). `timeline` keeps its reveal: the coach's Next reads the manifest's `revealLabel` first.
- Software-shaped (`learn/Placeholders.tsx`): `toggles` (`TogglesLearn`), `sources` (`SourcesLearn`), `injection` (`InjectionLearn`), `beforeAfter` (`BeforeAfterLearn`), `compare` (`CompareLearn`), and any `cards` screen with a `sim` (`SimCardsLearn`). Each is a clearly labelled placeholder that lists what the screen holds; the coach carries its heading, lead and note. Fill one by giving its named component a real body; the props stay the same.

## Prove

Every question, option and pass mark as written. The draw and the option shuffle are the live player's (`prove.ts`). The draw is random, so it happens after mount: the server and first client render share the authored order and Prove items stay hidden until drawn (no hydration mismatch for a learner who resumes on Prove). A `choose` item with a `sim` shows that tool at full size (`app/corporate-v2/tools`, in `BrowserFrame`, the sim's tool and tier) with the question in the coach. Without a `sim`, the question is a calm page and the options are in the coach. The result screen is worded exactly as the live player's.

## The practice contract

A practice component receives `PracticeProps<P>` (`practice/types.ts`):

| Prop | What |
|---|---|
| `practise` | The manifest's practice object, unfilled. Use `fill` for `{{firm.*}}`, `{{tool}}`, `{{class.*}}`. |
| `index` | Its index among the module's practices. |
| `manifest`, `track`, `firm` | The module, the resolved desk, the firm view. |
| `firmName`, `learnerName` | For the software's own chrome (account names, signatures). |
| `tool` | The learner's tool (below). A practice with its own `tool` in the manifest (a sandbox) may prefer that, as the live route does. |
| `fill` | The live player's `t()`. |
| `live` | False in a dev preview: no API calls, scripted replies only. |
| `setCoach(coach)` | Sets what the coach says: `eyebrow`, `title`, `task`, `children`, `verdict`, `hint`, `back`, `next`. The player adds the firm's rules. Call it from an effect keyed on the practice's own state, not on every render. |
| `recordAttempt(body)` | Records one sandbox or Fluent attempt (scores only), exactly as the live player does after each send. A no-op when not live. |
| `onComplete(result)` | Call once, when the live player would enable "Continue to Prove". `result` is `{ bestVerdict?, bestFluent? }`: the best sandbox verdict (Cleared) and best rubric verdict (Fluent). The player keeps the best of each, sends them with every later progress write, and moves to Prove. Cyber Awareness practices pass `{}`: in the live player they score nothing, they only unlock Prove. |
| `onBack` | Back to the last Learn screen. |
| `exitHref` | The course home. |

The practice draws only the left screen (the real software, `width:100%; height:100%`). Register it in `practice/registry.tsx` under its kind. Every kind the manifests use has an entry: `moments`, `inbox`, `phone`, `scene`, `outbox`, `payments`, `calls`, `reports` (Cyber Awareness); `sandbox`, `sort`, `situations`, `triage`, `inspect` (Cleared); `loop`, `spot`, `sources` (Fluent). Kinds without a v2 component show the labelled placeholder.

### The moments

Cyber Awareness M1's `moments` (spot the moment) is `app/corporate-v2/modules/cyber-m1/MomentsPractice.tsx`. The working morning plays out one moment at a time, in the manifest's order, where each would arrive: emails in Outlook and Teams messages in Teams (the shared `surfaces/outlook` and `surfaces/teams`) on the Windows desktop, and the "service desk" call ringing on the iPhone beside it, with what he says as Live Captions. The courier at reception asks over Teams. The learner looks behind each moment with the real controls: the sender's profile card, the link or button's true address (Outlook's tooltip and status line), Outlook's Report > Report phishing or Report junk, and Teams' "Report this message". The coach carries "Something is off" or "This one is fine", the five pressure buttons as chips for a moment that presses one, and the manifest's verdict. `onComplete({})` is called once every manipulative moment has its button named: the live player's gate.

### The phone

Cyber Awareness M3's `phone` is `app/corporate-v2/modules/cyber-m3/PhonePractice.tsx`. The iPhone is at centre stage over the dimmed laptop, sized to fit above the laptop's taskbar (as M7's calls are). Each moment shows the lock screen at its time, then what arrives: the Authenticator prompt (five in a row when prompt bombing), the account alert, the fake IT WhatsApp, the passkey sheet in Safari. Desk moments light the laptop up: Outlook's sign-in window shows the number to type, and Sam's Teams message arrives as a Windows notification that opens his chat in Teams. Approve and Deny are the real controls (number matching and Yes, "No, it's not me", the sheet's Continue or Close); Report, and the account alert's answers, are coach buttons. `onComplete({})` is the summary's "Continue to Prove", after the last moment.

### The outbox

Cyber Awareness M5's `outbox` (check the outbox) is `app/corporate-v2/modules/cyber-m5/Outbox.tsx`. Five drafts wait in Outlook and two shares in OneDrive in Edge. Attachments open in their own apps: workbooks in Excel (the hidden tab is found with the real Unhide), PDFs in Edge's viewer (selecting across a black box shows the words are still there). The learner uses the real control (Send, Copy link or Share, or changing who can open it in the share dialog), or clicks the wrong line on the screen (a recipient pill, its "+N", an attachment) through Compose's `onPick` and confirms it with "Fix this" in the coach. Marking, headlines and the summary are the live player's (`logic.ts`). `onComplete({})` is the summary's "Continue to Prove", after all seven.

### The payments

Cyber Awareness M6's `payments` is `app/corporate-v2/modules/cyber-m6/Payments.tsx`. Six payment requests arrive where they would: five emails in Outlook and one text on the iPhone (opened from its Home Screen). Each check is done where it is really done: the purchase order, supplier record and payment run in the firm's finance system (`surfaces/web/FinanceApp.tsx`, Ledgerwell) in Edge; invoices and the change-of-bank letter as PDFs in Edge; the address on Outlook's profile card; the directory in Outlook People; the call to the number on file from the iPhone. Pay and Hold are the payment run's own Approve and Hold; Report on an emailed request is Outlook's Report menu, and the coach also carries Report. Marking and totals are the live player's (`logic.ts`). `onComplete({})` is the week's "Continue to Prove", once all six are decided.

### The reports

Cyber Awareness M8's `reports` (Report It) is `app/corporate-v2/modules/cyber-m8/ReportsPractice.tsx`. Four things go wrong across one Thursday, each opening where it happened: the lookalike sign-in page in Edge going blank, the email to the wrong Sam in Outlook's Sent Items, the call in the iPhone's Recents, the empty luggage rack (a photo). The learner builds the report as the live player has it: who to tell and how (coach), and the route's real channel opens (the contact on the iPhone, a Teams chat, a new Outlook email); the details picked in the coach are written into the real message, or said as the call's Live Captions; then the real Send or End. After the fourth, the day's result; its Next is "Continue to Prove", and only then is `onComplete({})` called.

### The inbox

Cyber Awareness M2's `inbox` runs on the approved showpiece `app/corporate-v2/inbox/Inbox.tsx`, not edited. The showpiece draws its own `Workstation` and coach and reads Module 2's manifest itself, so the registry marks it `ownsShell` and the player renders it alone. It has no way to hand control back, so `InboxAdapter` listens on the way down for two clicks: the result's "Back to the start" (shown only once all eight are sorted with a tell for every phish, the same gate as the live player) calls `onComplete({})`, and the top bar's "Course" goes to the player's exit. The clean fix, for the inbox's owner: give `Inbox` an `onDone?: () => void` and an `exitHref?: string` (and ideally an `embedded` mode that renders only the screen and calls `setCoach`), then drop the click listener.

### The scene

Cyber Awareness M4's `scene` (spot the risk) is `app/corporate-v2/modules/cyber-m4/ScenePractice.tsx`. The manifest has two views. The café is the existing drawing (`app/cyber-awareness/scenes/SceneArt.tsx`) at full size, with its numbered spots as in the live player. The laptop is a real Windows 11 desktop built from the approved surfaces (`Laptop.tsx`), with no numbered spots: each of its six spots is a thing on the screen, in the manifest's order (`LAPTOP_THINGS` in `scene.ts`): the fake update pop-up in Edge, the download (Edge's Downloads button in BrowserFrame `actions`, with EdgeExtras opening the flyout), Leah's Teams toast, Company Portal's Teams update, Windows Update's restart toast (and Settings > Windows Update behind it), and the VPN shield in the tray. A click on the thing opens its spot in the coach. The coach carries the task, the spot's `seen`, the manifest's two calls, then the verdict (headings word for word from the live player, body = the spot's `why`), and lists every spot by view with a tick once called. A row or Next brings its thing into view. A call is final. `onComplete({})` is the coach's "Continue to Prove", shown once every spot has a call, right or wrong: the live player's gate. Words on the screen are checked against the manifest in `scene.test.ts`; anything the manifest does not give is marked GUESS in `laptopData.ts`.

### The calls

Cyber Awareness M7's `calls` is `app/corporate-v2/modules/cyber-m7/Calls.tsx`. Voice calls ring on the iPhone, centre stage over the dimmed Windows desktop (incoming, then in-call with Live Captions, then the lock screen). Video calls ring as a Teams toast on the desktop, then open the Teams Meeting with captions on and the participants pane open; a caller on a new account and anyone with them carry External. The caller's lines come up as captions one at a time; your own line shows at once. Replies are coach choices. The call's red button (iPhone End, Teams Leave) gives the best response that ends the call to ring a number you hold, and that response is left out of the coach list (`hangUpAt` in `logic.ts`); at a turn without one it gives the "call back" response (`redButtonAt`). Verdicts, "What happens", the truth, the week strip and the summary are the live player's wording. Video tiles show a photo per caller (`PHOTOS` in `pictures.tsx`, files in `public/corporate-v2/photos/`), falling back to CallArt (`noSelf`, a room each). `onComplete({})` is the summary's "Continue to Prove", reached once all five calls have ended: the live player's gate.

## Shared surfaces

Every practice draws its software from `app/corporate-v2/surfaces/`. Surfaces are props-driven and carry no course wording; the module passes data in and gets clicks back.

| Surface | What it gives |
|---|---|
| `windows/` | `WinDesk` (the Windows 11 desktop, taskbar, clock), `Toast`, `CompanyPortal`, `SettingsUpdate`. |
| `outlook/` | `OutlookSurface`: folders, list, reading pane (`Reading`), profile cards, People, `Compose`. Body paragraphs may be links or buttons (`MailLink`) with the true address in a tooltip and the status line; clicks go to `onLink`. Report > Report phishing / Report junk (ribbon and More actions) go to `onReport(id, how)`; Junk Email shows Outlook's banner. `onNewMail` makes New mail live. Compose's `onPick` reports a pill's name (`part: "pill"`), its × (`part: "remove"`), the "+N" (`kind: "more"`, set `expandMore: false` to keep it closed) and an attachment's open or remove, separately. |
| `teams/` | `TeamsSurface`: chat list with unread, the thread, the profile card, External tag and banner, a link's tooltip, file cards, "Report this message" with Teams' dialog (`onReport`), and a compose box that can be filled (`draft`) and sent (`onSend`). Same look as the approved inbox Teams, which is left as it is. |
| `teamscall/` | Teams incoming call and Meeting (captions, participants, `CameraArt`). |
| `phone/` | `IPhone`, `LockScreen`, `HomeScreen`, `Authenticator`, `Messages`, `WhatsApp`, `Call`, `PhoneApp`, `Passkey`, `useArrivals`. |
| `web/` | Edge pages: `MicrosoftSignIn`, `FakeUpdatePage`, `PdfViewer`, `ShareDialog`, `FinanceApp` (Ledgerwell; a narrow layout below 960px of width, so it fits beside the docked phone at 1366x768), `EdgeExtras`. |
| `excel/` | Excel with real hidden sheets and Unhide. |

## Progress, resume and completion

What the live route and player do, and what this player does the same:

- **The route** (`app/cyber-awareness/m/[n]/page.tsx`): signs in, checks the entitlement and the enrolment, builds the firm view (`firmViewOf`), the course map (each module `done` when its `ModuleProgress.completedAt` is set), the resume phase (`DB_TO_PHASE[phase]` when the module is not complete) and the tool (`practise.tool` for a sandbox, else `defaultToolFor(firm)`), then mounts the player with `live`.
- **Every screen change**, including the first: `POST /api/ai-cleared/progress` with `{ type: "screen", course, module, phase, screen, bestVerdict, bestFluent }`. On the result screen it adds `proveScore`, `proveTotal` and `completed: passed`. The server (`saveScreen` in `app/lib/aiCleared.ts`) max-merges the score, keeps the best verdicts, sets `completedAt` once on a pass (never clears it), then `completeIfFinished` stamps the enrolment complete when every module is done. This player sends the same body (`progress.ts`). `screen` is the live player's index for the same place (`V2Screen.legacy`), so a row means the same in both players; split Learn parts share their screen's number.
- **Attempts**: `{ type: "attempt", course, module, tool, verdict, counts, halted, fluent?, rubricScore? }` after each sandbox or Fluent send. Through `recordAttempt`.
- **Practice-only calls** (sandbox and Fluent): `/api/ai-cleared/grade`, `/api/ai-cleared/reply`, `/api/ai-fluent/grade`, `/api/ai-fluent/reply`, `/api/ai-fluent/playbook`. These belong inside those practice components when they are built.
- **Resume**: only the phase is read back; the player starts at the first screen of that phase, never later. `ModuleProgress.screen` is written but nothing reads it.
- **Dev preview**: `live={false}`: nothing is sent, as in `/dev/cyber-awareness`.

## The learner's tool

`cv2:tool` from localStorage (try/catch), else the firm-level tool the live route passes (`firmTool`, from `defaultToolFor`, copied into `toolChoice.ts` because `app/lib/aiCleared.ts` reaches Prisma), else Copilot. The first render uses the firm's tool; the stored pick takes over after mount. The top bar's tool chip "Change" goes to `pickerHref` (default `/dev/corporate-v2`, the picker).

## Going live (not done here)

Swap `ClearedPlayer` for `Player` in `app/cyber-awareness/m/[n]/page.tsx`, passing `firmTool={defaultToolFor(firm)}` and `pickerHref` of a real picker page. Only once every module of the course has passed review (rollout design, section 7).
