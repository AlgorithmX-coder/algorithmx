import { test, expect, type Page } from "@playwright/test";

/**
 * AI Fluent's Key card (UAT 12-14, point 20), on the offline v2 preview
 * (/dev/corporate-v2/ai-fluent: no database, scripted replies). The card
 * opens over a practice without moving it: what the learner typed and the
 * conversation so far are still there when it closes. It is not offered on
 * Prove.
 */

const TYPED = "Too long, and no amounts. Under 150 words.";

/* Press Key card until the dialog is up: a click that lands before the page
 * has hydrated does nothing. */
async function openCard(page: Page) {
  const dialog = page.getByRole("dialog", { name: "Key card" });
  await expect(async () => {
    if (!(await dialog.count())) await page.getByRole("button", { name: "Key card" }).click({ timeout: 2_000 });
    await expect(dialog).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 60_000 });
  return dialog;
}

test.describe("AI Fluent key card", () => {
  test.setTimeout(120_000);

  test("opens over a practice and closes with the typed text and the sends intact", async ({ page }) => {
    await page.goto("/dev/corporate-v2/ai-fluent?m=3&phase=practise&tool=chatgpt", { waitUntil: "domcontentloaded", timeout: 90_000 });
    /* the practice opens on the desktop: open the tool */
    const box = page.locator(".cv2-screen textarea").first();
    await expect(async () => {
      await page.getByRole("button", { name: "Open ChatGPT" }).click({ timeout: 2_000 });
      await expect(box).toBeVisible({ timeout: 1_000 });
    }).toPass({ timeout: 60_000 });

    /* one send, so there is a conversation to keep */
    await box.fill("Draft the board page on debtors for the finance director, as one page with the two decisions.");
    await box.press("Enter");
    const sent = page.locator(".cv2-screen").getByText("Draft the board page on debtors for the finance director", { exact: false }).first();
    await expect(sent).toBeVisible({ timeout: 30_000 });
    await expect(box).toHaveValue("");

    await box.fill(TYPED);
    const button = page.getByRole("button", { name: "Key card" });

    /* Escape */
    const dialog = await openCard(page);
    await expect(dialog).toContainText("Say what was wrong");
    await expect(dialog).toContainText("Ask it to check itself");
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(button).toBeFocused();
    await expect(box).toHaveValue(TYPED);
    await expect(sent).toBeVisible();

    /* the close button */
    await button.click();
    await dialog.getByRole("button", { name: "Close key card" }).click();
    await expect(dialog).toHaveCount(0);

    /* a click outside */
    await button.click();
    await expect(dialog).toBeVisible();
    await page.mouse.click(40, 300);
    await expect(dialog).toHaveCount(0);
    await expect(box).toHaveValue(TYPED);
    await expect(sent).toBeVisible();
  });

  test("keeps focus inside while open", async ({ page }) => {
    await page.goto("/dev/corporate-v2/ai-fluent?m=3", { waitUntil: "domcontentloaded", timeout: 90_000 });
    const dialog = await openCard(page);
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press("Tab");
      expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true);
    }
  });

  test("lists the earlier modules' cards in a later module", async ({ page }) => {
    await page.goto("/dev/corporate-v2/ai-fluent?m=5&done=all", { waitUntil: "domcontentloaded", timeout: 90_000 });
    const dialog = await openCard(page);
    await dialog.getByText("Module 3: Fix the prompt, not the output").click();
    await expect(dialog).toContainText("Four replies that always move the work on.");
  });

  test("is not offered on Prove", async ({ page }) => {
    await page.goto("/dev/corporate-v2/ai-fluent?m=3&phase=prove", { waitUntil: "domcontentloaded", timeout: 90_000 });
    await expect(page.locator(".cvp-opt").first()).toBeVisible({ timeout: 60_000 });
    await expect(page.getByRole("button", { name: "Key card" })).toHaveCount(0);
  });
});
