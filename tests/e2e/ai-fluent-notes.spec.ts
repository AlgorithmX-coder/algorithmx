import { test, expect, type Page } from "@playwright/test";

/**
 * AI Fluent's Notes (UAT 12-14, point 21), on the offline v2 preview
 * (/dev/corporate-v2/ai-fluent): nothing is sent, notes live in the page.
 * Write, edit and delete a note; save a key card from its Learn screen and
 * from the Key card drawer, once each; Notes is gone on Prove and back on
 * the result.
 */

async function openKeyCard(page: Page) {
  const panel = page.getByRole("dialog", { name: "Key card" });
  await expect(async () => {
    if (!(await panel.count())) await page.getByRole("button", { name: "Key card", exact: true }).click({ timeout: 2_000 });
    await expect(panel).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 60_000 });
  return panel;
}

async function openNotes(page: Page) {
  const panel = page.getByRole("dialog", { name: "Notes" });
  await expect(async () => {
    if (!(await panel.count())) await page.getByRole("button", { name: "Notes", exact: true }).click({ timeout: 2_000 });
    await expect(panel).toBeVisible({ timeout: 1_000 });
  }).toPass({ timeout: 60_000 });
  return panel;
}

test.describe("AI Fluent notes", () => {
  test.setTimeout(120_000);

  test("write, edit and delete a note", async ({ page }) => {
    await page.goto("/dev/corporate-v2/ai-fluent?m=4", { waitUntil: "domcontentloaded", timeout: 90_000 });
    const panel = await openNotes(page);
    await expect(panel).toContainText("Nothing saved yet. Write a note, or press Save to my notes on any key card.");

    const box = panel.getByLabel("Write a note");
    await expect(box).toBeFocused();
    await box.fill("Decisions first, then a flag, then one line each.");
    await panel.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByRole("status").filter({ hasText: "Saved to your notes." })).toBeVisible();
    await expect(box).toHaveValue("");
    await expect(panel).toContainText("Module 4: Summarise");
    await expect(panel).toContainText("Decisions first, then a flag, then one line each.");

    await panel.getByRole("button", { name: "Edit note" }).click();
    const edit = panel.getByLabel("Edit note");
    await edit.fill("Decisions first, a flag, one line each, under 100 words.");
    await panel.getByRole("button", { name: "Save", exact: true }).last().click();
    await expect(panel).toContainText("Decisions first, a flag, one line each, under 100 words.");

    await panel.getByRole("button", { name: "Delete note" }).click();
    await expect(panel).toContainText("Delete this note?");
    await panel.getByRole("button", { name: "Keep it" }).click();
    await expect(panel).toContainText("under 100 words");
    await panel.getByRole("button", { name: "Delete note" }).click();
    await panel.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(panel).toContainText("Nothing saved yet.");

    await page.keyboard.press("Escape");
    await expect(panel).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Notes", exact: true })).toBeFocused();
  });

  test("saves a key card once, from its Learn screen and from the Key card drawer", async ({ page }) => {
    await page.goto("/dev/corporate-v2/ai-fluent?m=4", { waitUntil: "domcontentloaded", timeout: 90_000 });
    const save = page.getByRole("button", { name: "Save to my notes" });
    /* the intro is not a key card: nothing to save there */
    await expect(page.locator(".cv2-nav .cv2-btn.pri")).toBeVisible({ timeout: 60_000 });
    await expect(save).toHaveCount(0);
    await expect(async () => {
      await page.locator(".cv2-nav .cv2-btn.pri").click({ timeout: 2_000 });
      await expect(save).toBeVisible({ timeout: 1_500 });
    }).toPass({ timeout: 60_000 });
    await save.click();
    await expect(page.getByRole("status").filter({ hasText: "Saved to your notes." })).toBeVisible();
    await expect(page.locator(".cv2-coach").getByRole("button", { name: "Saved", exact: true })).toBeDisabled();

    /* the drawer knows the card is saved, and saves the module's second card */
    const card = await openKeyCard(page);
    await expect(card.locator(".cvp-kc").first().getByRole("button", { name: "Saved", exact: true })).toBeDisabled();
    await card.locator("details.cvp-kc-fold summary").first().click();
    await card.getByRole("button", { name: "Save to my notes" }).first().click();
    await expect(card.getByRole("button", { name: "Saved", exact: true })).toHaveCount(2);
    await page.keyboard.press("Escape");
    await expect(card).toHaveCount(0);

    const panel = await openNotes(page);
    await expect(panel).toContainText("A summary for nobody, a summary for someone");
    await expect(panel).toContainText("Summarise this for the finance director");
    await expect(panel).toContainText("Four things to say");
    await expect(panel.locator(".fn-note")).toHaveCount(2);
  });

  test("an earlier module's card saves from the drawer", async ({ page }) => {
    await page.goto("/dev/corporate-v2/ai-fluent?m=5&done=all", { waitUntil: "domcontentloaded", timeout: 90_000 });
    const card = await openKeyCard(page);
    const m3 = card.locator("details.cvp-kc-fold").filter({ hasText: "Module 3: " });
    await m3.locator("summary").click();
    await m3.getByRole("button", { name: "Save to my notes" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Saved to your notes." })).toBeVisible();
    await expect(m3.getByRole("button", { name: "Saved", exact: true })).toBeDisabled();
    await page.keyboard.press("Escape");
    const panel = await openNotes(page);
    await expect(panel).toContainText("Module 3:");
    await expect(panel).toContainText("Four ways to iterate");
  });

  test("Notes is gone on Prove and back on the result", async ({ page }) => {
    await page.goto("/dev/corporate-v2/ai-fluent?m=4&phase=prove", { waitUntil: "domcontentloaded", timeout: 90_000 });
    await expect(page.locator(".cvp-opt").first()).toBeVisible({ timeout: 60_000 });
    await expect(page.getByRole("button", { name: "Notes", exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Key card", exact: true })).toHaveCount(0);
    const nextBtn = page.locator(".cv2-nav .cv2-btn.pri");
    for (let i = 0; i < 12; i++) {
      await expect(async () => {
        await page.locator(".cvp-opt:not([disabled])").first().click({ timeout: 2_000 });
        await expect(nextBtn).toBeEnabled({ timeout: 1_000 });
      }).toPass({ timeout: 30_000 });
      const label = (await nextBtn.textContent()) ?? "";
      await nextBtn.click();
      if (/See my result/.test(label)) break;
    }
    await expect(page.locator(".cvp-stamp")).toBeVisible();
    await openNotes(page);
  });
});
