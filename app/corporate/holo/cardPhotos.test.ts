import { describe, it, expect } from "vitest";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { AXC } from "./content";

/* Each course card on /corporate has its own photo, separate from the
 * office photo in the "how it runs" section, and every file it names is in
 * public/. */
const PUBLIC = join(process.cwd(), "public");

describe("corporate course card photos", () => {
  const list = AXC.courses.list;

  it("gives every card a different photo", () => {
    const srcs = list.map((c) => c.photo.webp);
    expect(new Set(srcs).size).toBe(list.length);
    for (const src of srcs) expect(src).not.toBe(AXC.how.photo.webp);
  });

  it("points at files that exist, webp and jpg", () => {
    for (const c of list) {
      for (const src of [c.photo.webp, c.photo.jpg]) {
        expect(existsSync(join(PUBLIC, src))).toBe(true);
      }
    }
  });

  it("sets an object position for each card", () => {
    for (const c of list) expect(c.photo.position).toMatch(/^\d+% \d+%$/);
  });
});
