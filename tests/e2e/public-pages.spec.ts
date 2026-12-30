import { test, expect } from "./fixtures";
import { test as bare } from "@playwright/test";

/**
 * Smoke tests for the public, auth-free pages.
 *
 * Goal: catch the class of regression bug we keep hitting - "the page
 * renders blank", "the button doesn't exist", "build breaks". Every test
 * here is fast (<5s) and runs on every push.
 *
 * Auth-required flows (lesson player, exercises, boss battle) need a
 * seeded test user and a separate db fixture - see tests/e2e/README.md
 * for the plan.  Once that's wired we'll add specs for the lesson flow.
 */

test.describe("Public pages render", () => {
  test("landing page loads and shows the brand", async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on("pageerror", (e) => consoleErrors.push(e.message));

    await page.goto("/");
    await expect(page).toHaveTitle(/AlgorithmX/i);
    // Body should have meaningful text - catches blank-page regressions.
    const bodyText = await page.locator("body").innerText();
    expect(bodyText.length).toBeGreaterThan(50);
    expect(consoleErrors, "page errors on /").toEqual([]);
  });

  test("login page shows email + password fields and forgot-password link", async ({
    page,
  }) => {
    await page.goto("/login");
    // Target by stable id, not placeholder copy (which the auth polish changed).
    await expect(page.locator("#login-email")).toBeVisible();
    await expect(page.locator("#login-password")).toBeVisible();
    await expect(page.locator('a[href="/forgot-password"]').first()).toBeVisible();
  });

  test("signup page renders the form", async ({ page }) => {
    await page.goto("/signup");
    // Signup has at least an email field somewhere
    await expect(page.locator("input[type='email']").first()).toBeVisible();
  });

  test("forgot-password page renders, validates and shows success", async ({
    page,
  }) => {
    await page.goto("/forgot-password");
    await expect(
      page.getByRole("heading", { name: /Reset your password/i })
    ).toBeVisible();

    // A valid email reaches the success state. Submit via the form's
    // requestSubmit() rather than clicking/pressing: a successful submit swaps
    // the whole form out for the success panel, unmounting the element under
    // any in-flight Playwright click/press, which then hangs for the full
    // action timeout (the flake we kept hitting). requestSubmit() fires React's
    // onSubmit (preventDefault honoured) and returns immediately. Wait for the
    // button to be enabled first so React has validated the email.
    await page.locator("#forgot-email").fill("test@example.com");
    await expect(page.getByRole("button", { name: /Send reset link/i })).toBeEnabled();
    await page.evaluate(() => document.querySelector("form")?.requestSubmit());
    // 15s budget: software-WebGL auth backdrop + parallel workers can stall
    // this tab's re-render well past the 5s default even though the API
    // answers in ~40ms (see gate-button-regression.spec.ts for the trace).
    await expect(page.getByText(/Check your email/i)).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("test@example.com")).toBeVisible({ timeout: 15_000 });
  });

  test("a course's own forgot-password page validates and shows success", async ({
    page,
  }) => {
    // Every course has its own forgot page in its Night Console (round 6);
    // the behaviour is the generic page's. Same requestSubmit() reasoning
    // and 15s budgets as the generic forgot-password test above.
    await page.goto("/cyberheroes/forgot-password");
    await expect(page.getByRole("heading", { name: /Reset your password/i })).toBeVisible();
    await expect(page.locator('a[href="/cyberheroes/login"]').first()).toBeVisible();
    await page.locator("#ca-email").fill("test@example.com");
    await expect(page.getByRole("button", { name: /Send reset link/i })).not.toHaveAttribute("aria-disabled", "true");
    await page.evaluate(() => document.querySelector("form")?.requestSubmit());
    await expect(page.getByText(/Check your email/i)).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("test@example.com")).toBeVisible({ timeout: 15_000 });
  });

  test("a course's own reset-password page without a token offers a new link", async ({
    page,
  }) => {
    await page.goto("/ai-fluent/reset-password");
    await expect(page.getByRole("heading", { name: /Link expired/i })).toBeVisible();
    await expect(page.locator('a[href="/ai-fluent/forgot-password"]').first()).toBeVisible();
  });

  test("course pages don't crash", async ({ page }) => {
    // We have four course landing pages. They've all rendered before;
    // this just guards against a future shared-component change taking
    // them out simultaneously.
    for (const path of [
      "/cyberheroes",
      "/cyberexplorers",
      "/cyberstart",
      "/cyberstart-pro",
      "/schools",
      "/schools/login",
    ]) {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(`${path}: ${e.message}`));
      await page.goto(path);
      await expect(page.locator("body")).toBeVisible();
      const text = await page.locator("body").innerText();
      expect(text.length, `${path} body text`).toBeGreaterThan(50);
      expect(errors, `pageerrors on ${path}`).toEqual([]);
    }
  });

  test("login link to forgot-password navigates correctly", async ({
    page,
  }) => {
    await page.goto("/login");
    // force:true skips the stability wait the animated auth page otherwise
    // flakes on; the link is visible and points to /forgot-password. 15s
    // budgets for the same reason as the forgot-password specs above: the
    // WebGL auth backdrop renders in software on CI and parallel workers can
    // stall this tab's first paint/navigation well past the 5s defaults.
    await page.locator('a[href="/forgot-password"]').first().click({ force: true, timeout: 15_000 });
    await expect(page).toHaveURL(/\/forgot-password/, { timeout: 15_000 });
  });

  test("auth-required routes redirect away when logged out", async ({
    page,
  }) => {
    // /dashboard requires a session - visiting it logged out should not
    // crash. It should either redirect to /login or render a guarded
    // shell. Either is acceptable; what we're catching is the page
    // throwing during render.
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/dashboard");
    await expect(page.locator("body")).toBeVisible();
    expect(errors, "pageerrors on /dashboard").toEqual([]);
  });
});

test.describe("Critical UI invariants", () => {
  test("Cyber Heroes course shows the ages 6-9 range", async ({
    page,
  }) => {
    // Regression guard: the course is for ages 6-9 (owner decision 2026-07-24,
    // PH review). Anchor on "ages" so the "Weeks 6-10" roadmap label never
    // masquerades as an age range.
    await page.goto("/cyberheroes");
    const text = await page.locator("body").innerText();
    expect(text).toMatch(/ages 6\s*[–-]\s*9(?!\d)/i);
    expect(text).not.toMatch(/ages 6\s*[–-]\s*10/i);
  });
});

/* Companies and learning groups enquire first and are invoiced (owner,
 * 2026-12-28; ORG_CARD_CHECKOUT_OPEN is false). The old card pages,
 * including old links that still carry ?course=, land on the enquiry
 * forms, and /corporate offers no way to pay by card. */
test.describe("No card checkout for organisations", () => {
  test("/corporate/buy lands on the companies enquiry form", async ({ page }) => {
    const res = await page.goto("/corporate/buy?course=both&seats=49");
    expect(res?.status()).toBeLessThan(500);
    const url = new URL(page.url());
    expect(url.pathname).toBe("/corporate");
    expect(url.hash).toBe("#enquiry");
  });

  test("/organisations/buy lands on the schools enquiry form", async ({ page }) => {
    await page.goto("/organisations/buy");
    const url = new URL(page.url());
    expect(url.pathname).toBe("/schools");
    expect(url.hash).toBe("#enquiry");
  });

  test("/corporate shows the £69 seat but no card buy link", async ({ page }) => {
    await page.goto("/corporate");
    const text = await page.locator("body").innerText();
    expect(text).toContain("£69");
    expect(text).not.toMatch(/your firm/i);
    expect(text).not.toMatch(/£99|£85|Team rate/);
    const heroPrice = page.locator("#top a.hprice");
    await expect(heroPrice).toContainText("£69");
    await expect(heroPrice).toHaveAttribute("href", "#pricing");
    expect(await page.locator('a[href*="/corporate/buy"], a[href*="/organisations/buy"]').count()).toBe(0);
  });
});

/* The launch password gate was lifted (owner 2026-10-18): the whole site is
 * public and no page redirects to /password. Member areas keep their own
 * account login, so a bare visitor is sent to that login, never to a gate.
 * `bare` carries no site_auth cookie. */
bare.describe("No launch gate", () => {
  for (const path of ["/", "/corporate", "/corporate/buy", "/ai-cleared", "/ai-fluent", "/pro", "/pro/course", "/ai-cleared/join/not-a-real-token", "/login", "/signup", "/forgot-password", "/privacy", "/terms", "/cyberheroes", "/cyberexplorers", "/ops", "/schools", "/cybersecurity"]) {
    bare(`${path} is reachable without a site password`, async ({ page }) => {
      const res = await page.goto(path);
      expect(res?.status(), "answers rather than errors").toBeLessThan(500);
      expect(new URL(page.url()).pathname, "no launch gate").not.toBe("/password");
    });
  }

  // Member areas still require the account login: a bare visitor is redirected
  // to that course's own sign-in (requireCourse), never to a /password launch
  // gate, with a callback back to where they were going.
  bare("/dashboard redirects to the Cyber Heroes sign-in", async ({ page }) => {
    await page.goto("/dashboard");
    const url = new URL(page.url());
    expect(url.pathname, "went to the course sign-in").toBe("/cyberheroes/login");
    expect(url.searchParams.get("callbackUrl"), "comes back to the dashboard").toBe("/dashboard");
  });

  // Every consumer course checks the licence on the server, so a bare visitor
  // never sees course content: they land on that course's own sign-in.
  for (const [path, signIn] of [
    ["/explorers", "/cyberexplorers/login"],
    ["/operators/portfolio", "/ops/login"],
    ["/pro/module01", "/pro/login"],
    ["/desk-ready/course", "/desk-ready/login"],
    ["/desk-ready/v2", "/desk-ready/login"],
    ["/desk-ready/m3", "/desk-ready/login"],
    ["/cyberhq", "/cyberheroes/login"],
  ] as const) {
    bare(`${path} sends a signed-out visitor to ${signIn}`, async ({ page }) => {
      await page.goto(path);
      expect(new URL(page.url()).pathname).toBe(signIn);
    });
  }
});
