import { describe, it, expect } from "vitest";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { AXP } from "./content";

/* The landing film in the /pro hero: the files it names are in public/, its
 * window bar, badge and label read as approved, and it sits above the module
 * strip with the password lab below it. */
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

  it("sits in the hero, with the password lab under the module strip", () => {
    const page = readFileSync(join(process.cwd(), "app/cyberstart-pro/ember/ProEmber.tsx"), "utf8");
    const order = ['className="pr9a-hero"', "<ProFilm", 'className="pr9a-strip"', "pr9a-try", "<PasswordLab", 'id="real"'].map((s) => page.indexOf(s));
    expect(order.every((i) => i > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(page.match(/<ProFilm/g)).toHaveLength(1);
  });

  it("heads the lab band without repeating the lab's own footer", () => {
    const T = AXP.tryLab;
    expect(`${T.h2Plain} ${T.h2Accent}`).toBe("Try a real lab. Right now.");
    expect(T.eyebrow).toBe("try it");
    expect(T.sub).toBe("Type a password and watch how fast it falls.");
    expect(AXP.passwordLab.footer.text).toContain("All 22 are hands-on");
  });
});
