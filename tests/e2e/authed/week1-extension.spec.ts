import { test, expect } from "@playwright/test";

/**
 * Week 1 extension ("Power-Up") guards.
 *
 * The seeded e2e account has Cyber Heroes but its progress is cleared, so it
 * has not finished Week 1. That is the case that must never dead-end: the
 * extension page explains which week opens it and offers a way back.
 *
 * The finish choice is reached with the ?screen= QA deep-link (enabled for
 * this build by E2E_TESTS; an out-of-range index lands on the last screen).
 */

test.describe("Week 1 extension", () => {
  test("before Week 1 is finished, the Power-Up page says what opens it", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    await page.goto("/lesson/1/extension");
    await expect(page.getByRole("heading", { name: /opens after Week 1/i })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole("link", { name: "Go to Week 1" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Back to my map" })).toBeVisible();
    expect(errors, "page errors on the locked Power-Up page").toEqual([]);
  });

  test("a week with no extension is a 404, not a broken page", async ({ page }) => {
    // Week numbers past the course never have one; real weeks gain theirs in turn.
    const res = await page.goto("/lesson/21/extension");
    expect(res?.status()).toBe(404);
  });

  test("finishing Week 1 offers both choices", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    await page.goto("/lesson/1?screen=999");
    await expect(page.getByRole("button", { name: /Go to Week 2/i })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole("button", { name: /Power up what you learnt/i })).toBeVisible();
    expect(errors, "page errors on the Week 1 finish screen").toEqual([]);
  });
});
