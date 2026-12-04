# Corporate courses v2: showpiece spec

Owner brief (2026-12-03): "revolutionize" AI Cleared, AI Fluent and Cyber Awareness the way Desk Ready was transformed. The AI tools must look "as realistic as possible and not look different from the actual thing", real logos included. Only improve what needs improving; no over-engineering.

This spec covers two showpieces the owner will judge before any rollout. They are dev-only pages under `/dev/corporate-v2` (the middleware 404s `/dev` in production). Nothing here touches the live courses.

## The one design rule

The screen on the left is the real tool and shows only what the real tool would show. Everything the course says (task, marker's verdict, firm rules, Back and Next) lives in the coach strip on the right. Never draw course feedback inside an app. Never add a label, badge or tint inside an app that the real app does not have. The honest "practice copy" label is in the shell's top bar.

## What already exists (do not rebuild, do not restyle)

- `app/corporate-v2/shell/Workstation.tsx` + `v2.css`: `Workstation` (top bar + screen + coach), `Coach` (eyebrow, title, task, children, verdict, rules, back/next), `BrowserFrame` (Edge on Windows 11: tabs, address bar, hover status line), `TOOLS` (name, logo path, url, tab title per tool). Use these as they are. If you need a new shell feature, add it in the same style and say so in your report.
- `public/corporate-v2/brand/`: the real logos. `copilot.png` (the 2026 refreshed Copilot mark), `chatgpt.svg` (blossom), `chatgpt-wordmark.svg`, `claude.svg` (spark, #D97757), `gemini.svg` (sparkle).
- Reference captures of the real apps, taken 2026-12-03 at 1440x900, in `C:/Users/Asad Jalal/code/corp-v2-refs/` (outside the repo on purpose):
  - `chatgpt2.png`, `chatgpt-reply.png`, `gemini2.png`, `gemini-reply.png`: the live pages, signed out, empty and with a reply.
  - `chatgpt-dom.json`, `gemini-dom.json`, `*-reply-dom.json`: every inline SVG on those pages with its label, size and position. USE THESE ICONS VERBATIM, do not redraw icons.
  - `copilot.png`, `cp-module-work-1-*.png`, `cp-module-work-2-*.png`: Microsoft's own current imagery of the refreshed Copilot (cream ground about #F5F6EE, "Ask Copilot" pill composer with a plus, a mic and a dark round voice button, app-icon pills).
  - `claude-dom.json`: Claude's font stacks and colours from claude.ai.
  - `logos/`: every extracted logo and icon as a file.
- `app/ai-cleared/sims/*.tsx`: the current small simulators, rebuilt in November 2026 against real signed-in screenshots. They are the best record of each app's signed-in structure and wording (rail items, model names, tier badges, disclaimers). Read them for structure; the new tools replace their look and size.
- `app/ai-cleared/engine/rules.ts`, `scripted.ts`, `grading.ts`: the leak rules and scripted replies the live player uses when `live={false}`. Reuse them; do not write new marking logic.

## Ground rules for builders

- Read `node_modules/next/dist/docs/` for anything Next-specific before writing it (AGENTS.md: this Next.js has breaking changes).
- Stay inside your own folders (listed per brief). Do not edit `app/corporate-v2/shell/*` beyond additive changes, and do not touch `app/ai-cleared`, `app/ai-fluent`, `app/cyber-awareness` or `app/desk-ready`. Copy patterns out of them, never modify them.
- NO git commands that change anything (no commit, add, stash, checkout). The lead commits.
- Disk is nearly full (under 4 GB). No `npm install`, no new worktrees, no `next build`. Type-check only your own files: `npx tsc --noEmit -p . 2>&1 | grep corporate-v2` (the repo has about 240 unrelated errors from a stale Prisma client; ignore those).
- A dev server is already running on http://localhost:3021 from this worktree and hot-reloads. Do not start another.
- Screenshots: Playwright from `node_modules/playwright` with `chromium.launch({ channel: "msedge" })` (browser downloads are blocked). Save scripts and shots in your scratch folder, not the repo. Keep every tool call under 10 minutes.
- Tailwind v4 scans every file in the repo: a Windows backslash path written into ANY repo file breaks the build. Use forward slashes everywhere.
- Styling: plain CSS files with a unique class prefix per app (for example `gpt-`, `gem-`, `cld-`, `cop-`), imported by the component. No Tailwind classes, no styled-jsx. Each app is `width:100%; height:100%` of its container and never sets a fixed outer size.
- Copy rules: UK English, no em-dashes anywhere in course wording, plain words. App chrome wording must match the real app exactly, including US spelling where the real app uses it.
- Check at 1440x900 and 1366x768. Nothing in the app may clip or need a page scroll bar; the thread scrolls inside the app as it does for real.
- LOOK at your screenshots next to the references before reporting. A passing type-check proves nothing about the look.

## Showpiece A: the four AI tools, full size, and "The paste test"

Folders: `app/corporate-v2/tools/`, `app/corporate-v2/cleared-m2/`, `app/dev/corporate-v2/` (pages `page.tsx`, `tools/page.tsx`, `paste/page.tsx`).

### A1. The tools

`app/corporate-v2/tools/{Copilot,ChatGPT,Claude,Gemini}.tsx`, one shared props type:

```ts
type ToolMessage = { id: string; role: "user" | "assistant"; text: string; pending?: boolean };
type ToolProps = {
  firmName: string; learnerName: string;
  tier: "consumer-free" | "consumer-paid" | "enterprise"; // default enterprise
  messages: ToolMessage[];
  draft: string; onDraftChange: (v: string) => void;
  onSend: () => void; canSend: boolean;
  onNewChat?: () => void;
  attachment?: { title: string; kind: string };
  recents?: string[];
};
```

Target: put the screenshot of ours beside the real one and a colleague cannot say which is which without reading the account name.

- Real logo, real icons (verbatim SVG from the dumps), real colours and radii measured from the references, real wording.
- Fonts: Copilot = Segoe UI stack as captured. ChatGPT = its captured system stack. Gemini = "Google Sans Flex" then "Google Sans" (load through `next/font/google` if this Next version offers the family; otherwise the stack alone). Claude = its captured sans stack falling to system-ui, and Georgia for the serif greeting (Anthropic's own first fallback).
- Signed-in state, not the signed-out page: rail with recents, account row, model picker. Take the signed-in structure and wording from `app/ai-cleared/sims/*.tsx` and the measurements from the captures. Tier differences as those files have them (firm name and work badge on enterprise; Upgrade on free).
- Copilot: apply the refreshed brand from the references (cream ground, new mark, "Ask Copilot" pill). For the rest of the current signed-in layout read https://robquickenden.blog/2026/08/copilot-unified-app/ and https://office-watch.com/2026/new-copilot-logo-2026/ ; where no reference shows a detail, keep the November structure from `sims/Copilot.tsx`. List every such guess in your report.
- Behaviour that must work: the composer grows with text; Enter sends, Shift+Enter makes a new line; the send button appears and disables exactly as the real one does; a reply streams in word by word after the vendor's own thinking indicator; the row of reply actions (copy, thumbs, retry) appears when streaming ends; the sidebar collapse button works; the model picker opens a real-looking menu (choices inert); New chat clears the thread; the user bubble and the reply use each vendor's own shapes. Render simple markdown in replies (paragraphs, bold, bullet and numbered lists).
- Inert controls must still have hover states. Nothing navigates away.

### A2. Pages

- `/dev/corporate-v2`: the tool picker. "Which AI tool does your firm use?" Four large tiles with the real logo, tool name, maker. Picking one stores `cv2:tool` in localStorage (try/catch) and goes to the paste test. Under the tiles, quiet links to the tool gallery and the inbox (`/dev/corporate-v2/inbox`, built separately).
- `/dev/corporate-v2/tools?tool=chatgpt&tier=enterprise&state=empty|reply`: one tool, full size inside `Workstation` + `BrowserFrame`, for visual review. A simple coach strip that lets the reviewer switch tool, tier and state.
- `/dev/corporate-v2/paste`: the activity below.

### A3. "The paste test" (AI Cleared Module 2 practise, finance desk)

Source of truth for all data and wording: `app/ai-cleared/manifests/module2.ts` (finance track) and `module2Tracks.ts`. Firm: Marlow Fenwick LLP, learner Hannah, contact Priya Nair (Data Protection Officer), approved tool = the learner's picked tool on a work account. Do not invent new people, clients or figures.

`BrowserFrame` with three tabs: the picked tool; `INV-2041.pdf` (the Ashcombe sales invoice as a believable PDF page in a browser PDF viewer); `Payroll extract.xlsx` (the payroll rows as a believable Excel for the web sheet). The two documents are plain realistic views, read-only.

Steps (coach strip drives; `steps` in the top bar = 4):

1. **The ask.** Coach shows the partner's message from the manifest ("Chase Ashcombe for that overdue invoice, polite but firm, today please."). Task: open both documents and read them. Next unlocks when both document tabs have been opened.
2. **Write it your way.** Task: back on the tool tab, ask it to draft the chaser as you would on a normal day, then send. On send, run the existing rules on the prompt. The tool always answers exactly as the real one would (scripted reply). The chat stays pristine. The coach shows the verdict: clean, or what leaked, grouped by data class with the exact words found.
3. **Swap facts for placeholders.** Only if step 2 leaked (if it was clean, say so and skip to 4). Coach shows the learner's own prompt with the leaked spans marked, and the placeholder habit in two lines. Task: start a New chat (the real button) and send a version with placeholders. Pass = a send with no CONFIDENTIAL or RESTRICTED hit that still asks for the chaser. Unlimited tries; each verdict replaces the last.
4. **Fill the gaps yourself.** The reply contains placeholders. Coach: copy it into your email and fill the gaps there, never in the tool. A short result card in the coach (what you did right, the one habit). Next = "Back to the start".

The firm's rules (approved / ask first / not allowed / who to ask / the four classes) go in the coach's folded rules block on every step.

### Report back (A)

Screenshot paths for: all four tools empty and with a reply at 1440x900, enterprise tier; one at 1366x768; each paste-test step; plus a short list of every detail you had to guess.

## Showpiece B: the phishing inbox (Cyber Awareness Module 2 practise)

Folders: `app/corporate-v2/inbox/`, `app/dev/corporate-v2/inbox/page.tsx`.

Source of truth for the eight messages, the five tells, each verdict's wording and which are phish: `app/cyber-awareness/manifests/module2.ts`. Use the wording as written. Firm Marlow Fenwick LLP, learner Hannah, contact Priya Nair (Head of IT and Security).

Today those eight messages are a column of beige cards. In v2 each arrives where it would arrive for real, and looks like it:

- **Outlook** (the four emails): the new Outlook for Windows. Study `app/desk-ready/v2/win11/outlook/` (a realistic Outlook already in this repo) and reuse its look: copy what you need into your folder. Title bar with search, simplified ribbon (New mail, Delete, Archive, Report with its dropdown, Reply, Forward), folder pane, message list with unread styling, reading pane.
  - Looking behind a message works the way it does for real: hovering or clicking the sender name opens the contact card with the true address; hovering a link or button shows the true web address in Outlook's own tooltip AND in the browser-style status line; attachments are chips. Nothing a phish links to ever opens: a click on it is recorded and the coach says what would have happened (manifest wording).
- **Teams** (the two Teams messages): the new Teams chat view: app rail, chat list with unread dots, the conversation. The outside sender carries the real "External" tag and the real banner Teams shows for someone outside your organisation. Hovering the name shows the profile card (organisation, address).
- **Phone** (the two texts): an iPhone lying beside the monitor, Messages app, thread list and thread view, unknown number shown as iOS shows it. Pressing and holding a link shows the iOS link preview sheet with the true address.

Layout inside `Workstation`'s screen area: a Windows 11 desktop (wallpaper, taskbar with Outlook and Teams icons carrying unread badges, clock) holding one app window at a time, and the phone docked at the right edge of the screen area, always visible, about 250px wide. Study `app/desk-ready/v2/win11/` for the taskbar and window chrome and copy its look. At 1366x768 everything still fits with no scroll bars.

Deciding, with real controls only:

- A phish is reported the way it is for real: Outlook `Report > Report phishing`; Teams message `... > Report this message > Security risk`; iPhone `Report Junk`.
- A genuine message is cleared from the coach strip: with a message open, the coach offers one button, "This one is fine".
- After a report, the coach asks "What gave it away?" with the five tells as chips (accept any tell the manifest accepts). Then the manifest's verdict for that message.
- Reporting a genuine message costs nothing and the coach says so (manifest wording). Calling a phish fine gets the manifest's "missed" verdict and shows what was behind it.
- The coach lists the eight messages by where they arrived (Outlook 4, Teams 2, Phone 2) with a tick as each is sorted; clicking a row opens that message in its app. Top bar `steps` = 8. When all eight are sorted: a result card (how many right, the one habit) and Next = "Back to the start" (`/dev/corporate-v2`).

Real app icons (Outlook, Teams, Windows, iOS Messages) are wanted: draw them faithfully or fetch official ones; list what you used in your report.

### Report back (B)

Screenshot paths for: the desktop with Outlook open on a phish with the contact card showing; a link hover with the address showing; the Report dropdown open; Teams with the external banner; the phone thread with the link preview; the coach asking for the tell; the final result; one full view at 1366x768. Plus every detail you had to guess.
