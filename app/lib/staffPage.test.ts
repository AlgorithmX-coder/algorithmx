import { readFileSync, readdirSync } from "fs";
import { join } from "path";
import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ session: null as null | { user: { id: string } }, staff: false }));
vi.mock("@/app/lib/auth", () => ({ auth: async () => h.session }));
vi.mock("@/app/lib/aiClearedStaff", () => ({ isStaffUser: async () => h.staff }));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`redirect ${to}`);
  },
}));

import { staffPage } from "./staffPage";

beforeEach(() => {
  h.session = null;
  h.staff = false;
});

describe("staffPage", () => {
  it("sends somebody signed out to the staff sign-in", async () => {
    h.staff = true;
    await expect(staffPage()).rejects.toThrow("redirect /admin-login");
  });
  it("refuses an ordinary account", async () => {
    h.session = { user: { id: "u1" } };
    expect(await staffPage()).toBe(false);
  });
  it("lets staff in", async () => {
    h.session = { user: { id: "u1" } };
    h.staff = true;
    expect(await staffPage()).toBe(true);
  });
});

/* The layout cannot protect a page, so each page has to protect itself. A
   new page under /admin that forgets is caught here rather than in public. */
function pagesUnder(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? pagesUnder(join(dir, e.name)) : e.name === "page.tsx" ? [join(dir, e.name)] : [],
  );
}

describe("every page under /admin", () => {
  const pages = pagesUnder(join(process.cwd(), "app", "admin"));
  it("is found", () => expect(pages.length).toBeGreaterThanOrEqual(8));
  it.each(pages)("checks for staff before anything else: %s", (file) => {
    const src = readFileSync(file, "utf8").replace(/\r\n/g, "\n");
    expect(src).toMatch(/export default async function \w+\([^\n]*\) \{\n  if \(!\(await staffPage\(\)\)\) return null;\n/);
  });
});
