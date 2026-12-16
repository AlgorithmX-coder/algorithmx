import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  DYNAMIC_ROUTES,
  VALUE_PLACEHOLDER,
  analyticsPath,
  analyticsReferrer,
  analyticsUrl,
  looksPrivate,
} from "./analyticsPath";

/** Every page and route handler in the app folder, as a route path. */
function appRoutes(): string[] {
  const root = join(process.cwd(), "app");
  const out: string[] = [];
  const walk = (dir: string, segs: string[]) => {
    const entries = readdirSync(dir, { withFileTypes: true });
    if (entries.some((e) => e.isFile() && /^(page|route)\.(t|j)sx?$/.test(e.name))) {
      out.push("/" + segs.join("/"));
    }
    for (const e of entries) {
      if (!e.isDirectory() || e.name === "node_modules" || e.name.startsWith("_")) continue;
      /* Route groups and parallel slots are not part of the address. */
      const skip = (e.name.startsWith("(") && e.name.endsWith(")")) || e.name.startsWith("@");
      walk(join(dir, e.name), skip ? segs : [...segs, e.name]);
    }
  };
  walk(root, []);
  return [...new Set(out)].sort();
}

const routes = appRoutes();
const dynamicRoutes = routes.filter((r) => r.includes("["));
const staticRoutes = routes.filter((r) => !r.includes("["));

describe("analytics route list", () => {
  it("finds the app routes", () => {
    expect(staticRoutes.length).toBeGreaterThan(50);
    expect(dynamicRoutes.length).toBeGreaterThan(10);
  });

  it("covers every dynamic route in the app folder", () => {
    const missing = dynamicRoutes.filter((r) => !(r in DYNAMIC_ROUTES));
    expect(missing, "add each new dynamic route to DYNAMIC_ROUTES in analyticsPath.ts").toEqual([]);
  });

  it("lists no route that is not in the app folder", () => {
    const stale = Object.keys(DYNAMIC_ROUTES).filter((r) => !dynamicRoutes.includes(r));
    expect(stale).toEqual([]);
  });

  it("sends every static route exactly as it is", () => {
    const changed = staticRoutes.filter((r) => analyticsPath(r) !== r);
    expect(changed).toEqual([]);
  });

  it("never sends a label that is itself a different page", () => {
    for (const label of Object.values(DYNAMIC_ROUTES)) {
      if (label === null) continue;
      expect(staticRoutes).not.toContain(label);
    }
  });

  it("sends each grouped route as its label, whatever the value", () => {
    for (const [pattern, label] of Object.entries(DYNAMIC_ROUTES)) {
      if (label === null) continue;
      const sample = pattern.replace(/\[[^\]]+\]/g, "Zq7xK2mP9vB4nR8tY3wL");
      expect(analyticsPath(sample)).toBe(label);
      expect(analyticsPath(pattern)).toBe(label);
    }
  });
});

describe("analyticsPath", () => {
  it("groups invite, class and admin addresses", () => {
    expect(analyticsPath("/ai-cleared/join/team-3f9a8b7c6d5e4f3a2b1c")).toBe("/ai-cleared/join/invite");
    expect(analyticsPath("/schools/join/abc")).toBe("/schools/join/invite");
    expect(analyticsPath("/c/ABCD-EFG")).toBe("/c/code");
    expect(analyticsPath("/schools/classes/cls1/report/pupil1")).toBe("/schools/classes/class/report/pupil");
    expect(analyticsPath("/admin/individuals/ck123")).toBe("/admin/individuals/person");
  });

  it("keeps catalogue values such as weeks and modules", () => {
    expect(analyticsPath("/lesson/4")).toBe("/lesson/4");
    expect(analyticsPath("/ai-fluent/m/12")).toBe("/ai-fluent/m/12");
    expect(analyticsPath("/purchase/cyber-heroes")).toBe("/purchase/cyber-heroes");
    expect(analyticsPath("/desk-ready/v2/sim")).toBe("/desk-ready/v2/sim");
  });

  it("sends the pattern when a catalogue value does not look like one", () => {
    expect(analyticsPath("/lesson/ck9x8y7z6w5v4u3t2s1r")).toBe("/lesson/[week]");
    expect(analyticsPath("/purchase/someone@example.com")).toBe("/purchase/[slug]");
  });

  it("replaces code-like segments on an unknown address", () => {
    expect(analyticsPath("/nowhere/3f9a8b7c-6d5e-4f3a-8b1c-0a1b2c3d4e5f")).toBe(`/nowhere/${VALUE_PLACEHOLDER}`);
    expect(analyticsPath("/nowhere/a1b2c3d4e5f6g7h8i9j0/next")).toBe(`/nowhere/${VALUE_PLACEHOLDER}/next`);
    expect(analyticsPath("/nowhere/1234567")).toBe(`/nowhere/${VALUE_PLACEHOLDER}`);
    expect(analyticsPath("/nowhere/name%40example.com")).toBe(`/nowhere/${VALUE_PLACEHOLDER}`);
    expect(analyticsPath("/nowhere/page")).toBe("/nowhere/page");
  });

  it("drops the query and hash", () => {
    expect(analyticsPath("/reset-password?token=abc#x")).toBe("/reset-password");
    expect(analyticsPath("")).toBe("/");
  });

  it("tells code-like segments from words", () => {
    expect(looksPrivate("ai-cleared")).toBe(false);
    expect(looksPrivate("reset-password")).toBe(false);
    expect(looksPrivate("module-07")).toBe(false);
    expect(looksPrivate("Zq7xK2mP9vB4nR8tY3wL")).toBe(true);
  });
});

describe("analyticsUrl", () => {
  it("keeps the origin and campaign keys, drops every other key", () => {
    expect(
      analyticsUrl("https://algorithmx.io/reset-password?token=abc&utm_source=mail&ref=news"),
    ).toBe("https://algorithmx.io/reset-password?utm_source=mail&ref=news");
    expect(analyticsUrl("https://algorithmx.io/corporate/buy/thanks?session_id=cs_test_123")).toBe(
      "https://algorithmx.io/corporate/buy/thanks",
    );
    expect(analyticsUrl("https://algorithmx.io/login?callbackUrl=%2Fschools%2Fjoin%2Fabc")).toBe(
      "https://algorithmx.io/login",
    );
  });

  it("handles relative addresses", () => {
    expect(analyticsUrl("/c/ABCD-EFG?x=1")).toBe("/c/code");
  });
});

describe("analyticsReferrer", () => {
  it("groups a referrer from our own pages", () => {
    expect(analyticsReferrer("https://www.algorithmx.io/schools/join/abc?confirm=1")).toBe(
      "https://www.algorithmx.io/schools/join/invite",
    );
    expect(analyticsReferrer("http://localhost:3000/c/ABCD-EFG", "localhost:3000")).toBe(
      "http://localhost:3000/c/code",
    );
  });

  it("leaves other sites alone and drops what it cannot read", () => {
    expect(analyticsReferrer("https://www.google.com/")).toBe("https://www.google.com/");
    expect(analyticsReferrer("")).toBeNull();
    expect(analyticsReferrer("not a url")).toBeNull();
  });
});
