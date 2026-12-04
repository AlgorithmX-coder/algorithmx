# Corporate v2: brief every builder reads first

You are one of several builders working at the same time in the same worktree, `C:/Users/Asad Jalal/code/algorithmx-cleared`, branch `feat/corporate-v2-showpiece`. The owner approved two showpieces and asked that the rollout be built to the same standard. Read these before writing code:

1. `docs/corporate/v2-showpiece-spec.md`: the one design rule, what already exists, and the ground rules for builders (all still apply).
2. `docs/corporate/v2-rollout-design.md`: the standard checklist (section 2), the surfaces table (section 3), the module designs (section 5).
3. The approved showpieces themselves, which are the bar: `app/corporate-v2/inbox/` (Windows desktop, Outlook, Teams, iPhone Messages) and `app/corporate-v2/tools/` + `app/corporate-v2/cleared-m2/`. Open them in the browser at http://localhost:3021/dev/corporate-v2/inbox and /dev/corporate-v2/paste before you start.

## Working together

- Stay inside the folders your brief gives you. You may import from any other folder; you may not edit it. If you need a change elsewhere, say so in your report.
- No git commands that change anything. The lead commits.
- The dev server on :3021 is already running and hot-reloads. Do not start another, do not run `next build`, do not `npm install`.
- Type-check only your own files: `npx tsc --noEmit -p . 2>&1 | grep corporate-v2` (ignore the unrelated errors elsewhere).
- Screenshots: Playwright from `node_modules/playwright`, `chromium.launch({ channel: "msedge" })`. Scripts and screenshots go in your own scratch folder `C:/Users/Asad Jalal/code/corp-v2-refs/build-<your id>/`, never in the repo. Keep each tool call under 10 minutes.
- Forward slashes in every file you write (Tailwind scans every repo file; a backslash path breaks the build).
- Plain CSS with your own class prefix, imported by the component. No Tailwind classes, no styled-jsx.
- Next.js here has breaking changes: read `node_modules/next/dist/docs/` before writing anything Next-specific (routes, pages, metadata).

## Real software, really

- Every surface must pass this test: a screenshot of ours beside the real one, and a colleague cannot tell which is which without reading the names.
- Where the real thing is a public page you can open (for example the Microsoft sign-in page, a SharePoint help page with screenshots, Microsoft's own support articles with screenshots), capture it with Playwright first and build from the capture. Never type a credential into a real site, never submit a real form, never sign in.
- Where you cannot capture (iOS, signed-in Microsoft 365), build from Microsoft's or Apple's own published screenshots and support pages, and from the existing surfaces in this repo. List every detail you guessed.
- Real wording in app chrome. The firm is in the UK, so Microsoft apps (Windows, Outlook, Teams, Excel, Word, Edge, SharePoint, Company Portal) show their English (United Kingdom) display language: "organisation", "Favourites", "Personalisation", "colour", dates as 04/12/2026. Apps that do not localise spelling (ChatGPT, Claude, Gemini, WhatsApp) keep their own wording. Course wording is UK English, no em-dashes.
- No course wording inside an app, including in demo data: no "Example details", "for practice" or similar notes on a screen. The shell's "Practice copy" chip already says it.
- Surfaces are driven by props (content passed in), fill their container (`width:100%; height:100%`), and contain no course wording.

## Report back

Paths to your screenshots, the files you made, anything you needed changed outside your folders, and the list of guesses. Do not report done until you have LOOKED at the screenshots next to the references.
