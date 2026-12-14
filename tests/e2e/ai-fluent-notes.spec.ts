import { test, expect, type Page } from "@playwright/test";

/**
 * AI Fluent's Notes (UAT 12-14, point 21), on the offline v2 preview
 * (/dev/corporate-v2/ai-fluent): nothing is sent, notes live in the page.
 * Write, edit and delete a note; save a Learn screen; and a Prove item's
 * answers stay usable with the notes open.
 */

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

  test("saves a Learn screen to the notes", async ({ page }) => {
    await page.goto("/dev/corporate-v2/ai-fluent?m=4", { waitUntil: "domcontentloaded", timeout: 90_000 });
    const save = page.getByRole("button", { name: "Save to my notes" });
    await expect(async () => {
      await page.locator(".cv2-nav .cv2-btn.pri").click({ timeout: 2_000 });
      await expect(save).toBeVisible({ timeout: 1_500 });
    }).toPass({ timeout: 60_000 });
    await save.click();
    await expect(page.getByRole("status").filter({ hasText: "Saved to your notes." })).toBeVisible();
    await expect(page.getByRole("button", { name: "Saved to my notes" })).toBeDisabled();
    const panel = await openNotes(page);
    await expect(panel).toContainText("A summary for nobody, a summary for someone");
    await expect(panel).toContainText("Summarise this for the finance director");
  });

  test("a Prove item's answers stay usable with the notes open", async ({ page }) => {
    await page.goto("/dev/corporate-v2/ai-fluent?m=4&phase=prove", { waitUntil: "domcontentloaded", timeout: 90_000 });
    await expect(page.locator(".cvp-opt").first()).toBeVisible({ timeout: 60_000 });
    const panel = await openNotes(page);
    await page.locator(".cvp-opt").first().click();
    await expect(page.locator(".cvp-opt[data-state='right']")).toHaveCount(1);
    await expect(panel).toBeVisible();
  });
});
