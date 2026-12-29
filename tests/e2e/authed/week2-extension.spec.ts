import { test, expect } from "@playwright/test";

/**
 * Week 2 extension ("Power-Up") guards, the same shape as Week 1's.
 *
 * The seeded e2e account has Cyber Heroes but its progress is cleared, so it
 * has not finished Week 2. The Power-Up page must explain which week opens
 * it and offer a way back, never a dead end.
 *
 * The finish choice is reached with the ?screen= QA deep-link (enabled for
 * this build by E2E_TESTS; an out-of-range index lands on the last screen).
 */

test.describe("Week 2 extension", () => {
  test("before Week 2 is finished, the Power-Up page says what opens it", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    await page.goto("/lesson/2/extension");
    await expect(page.getByRole("heading", { name: /opens after Week 2/i })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole("link", { name: "Go to Week 2" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Back to my map" })).toBeVisible();
    expect(errors, "page errors on the locked Power-Up page").toEqual([]);
  });

  test("finishing Week 2 offers both choices", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    await page.goto("/lesson/2?screen=999");
    await expect(page.getByRole("button", { name: /Go to Week 3/i })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole("button", { name: /Power up what you learnt/i })).toBeVisible();
    expect(errors, "page errors on the Week 2 finish screen").toEqual([]);
  });
});
