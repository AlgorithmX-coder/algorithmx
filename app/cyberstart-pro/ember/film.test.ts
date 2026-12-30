import { describe, it, expect } from "vitest";
import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { AXP } from "./content";

/* The landing film band on /pro: the files it names are in public/, and its
 * window bar, badge and label read as approved. */
const PUBLIC = join(process.cwd(), "public");

describe("/pro landing film", () => {
  const F = AXP.film;

  it("points at a film and a poster that exist", () => {
    for (const src of [F.video.src, F.video.poster]) {
      expect(src.startsWith("/pro/")).toBe(true);
      const file = join(PUBLIC, src);
      expect(existsSync(file)).toBe(true);
      expect(statSync(file).size).toBeGreaterThan(0);
    }
    expect(F.video.src.endsWith(".mp4")).toBe(true);
    expect(F.video.poster.endsWith(".jpg")).toBe(true);
  });

  it("labels the film and its window", () => {
    expect(F.video.ariaLabel).toBe("Cyber Pro film");
    expect(F.titleBar).toBe("Cyber Pro · the film");
    expect(F.badge).toBe("Film · 0:32");
    expect(F.sound).toEqual({ on: "Play with sound", mute: "Mute", play: "Play the film with sound" });
    expect(F.anchorId).toBe("film");
  });
});
