import { test, expect } from "@playwright/test";

/**
 * A browser that cannot draw 3D (3D switched off, very old graphics) must
 * still get the whole lesson: the 3D scene behind the screens is decoration,
 * and it once took the page down with "Something went wrong".
 */
test("a Heroes lesson opens and moves on in a browser with no 3D", async ({ page }) => {
  test.setTimeout(75_000);
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      if (/webgl/i.test(type)) {
        document.documentElement.dataset.asked3d = "yes";
        return null;
      }
      return (real as (...a: unknown[]) => unknown).call(this, type, ...rest);
    } as typeof HTMLCanvasElement.prototype.getContext;
  });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));

  await page.goto("/lesson/1?screen=7");
  await expect(page.getByText("You just learned", { exact: true })).toBeVisible({ timeout: 10_000 });
  // The scene really was tried, and refused: otherwise this test proves nothing.
  await expect(page.locator("html[data-asked3d=yes]")).toHaveCount(1, { timeout: 10_000 });
  const keepGoing = page.getByRole("button", { name: /Keep going/i });
  await expect(keepGoing).toBeEnabled({ timeout: 10_000 });
  // Taps are held back until the voice has read the screen out, so allow for that.
  await keepGoing.click({ timeout: 45_000 });
  await expect(page.getByText("You just learned", { exact: true })).toBeHidden({ timeout: 10_000 });
  await expect(page.getByText("Something went wrong")).toHaveCount(0);
  expect(errors).toEqual([]);
});
