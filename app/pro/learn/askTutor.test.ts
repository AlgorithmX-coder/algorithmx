import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import AskTutor, { askTutorError } from "./AskTutor";
import { askTutorStage, TEACHING_LIMIT, topicTeaching } from "./askTutorContext";
import type { LessonManifest } from "./types";

/* "Ask the tutor" is for Cyber Pro (18+) only, sends the topic without the
 * answers to its checks, and says plainly when the day's allowance is used. */

const lessons = import.meta.glob("../lessons/*/index.ts", { eager: true, import: "default" }) as unknown as Record<string, { topics: LessonManifest[] }>;
const topics = Object.values(lessons).flatMap((w) => w.topics);

const ROOT = process.cwd();
const SKIP = new Set(["node_modules", ".next", ".git", "public", ".claude", "coverage", "test-results", "playwright-report"]);
function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) sourceFiles(p, out);
    else if (/\.(tsx?|jsx?|mjs)$/.test(name)) out.push(p);
  }
  return out;
}
const rel = (p: string) => relative(ROOT, p).split(sep).join("/");

describe("Ask the tutor stays inside Cyber Pro", () => {
  const files = ["app", "components", "lib", "src"].flatMap((d) => {
    try { return sourceFiles(join(ROOT, d)); } catch { return []; }
  });

  it("is imported only by files under app/pro", () => {
    const importers = files.filter((f) => /from\s+["'][^"']*\/AskTutor["']|import\(["'][^"']*\/AskTutor["']\)/.test(readFileSync(f, "utf8")));
    expect(importers.length).toBeGreaterThan(0);
    for (const f of importers) expect(rel(f)).toMatch(/^app\/pro\//);
  });

  it("is never reachable from the children's courses", () => {
    const children = files.filter((f) => /^app\/(cyberheroes|cyberexplorers|ops|cyberstart|lesson|heroes|explorers)\//.test(rel(f)));
    expect(children.length).toBeGreaterThan(0);
    for (const f of children) {
      const src = readFileSync(f, "utf8");
      expect(src, rel(f)).not.toMatch(/AskTutor|askTutorContext|\/api\/pro\/tutor/);
    }
  });

  it("is the only new caller of the tutor route, besides the Check screen", () => {
    const callers = files.filter((f) => !/\.test\.tsx?$/.test(f) && readFileSync(f, "utf8").includes('"/api/pro/tutor"')).map(rel).sort();
    expect(callers).toEqual(["app/lib/sentryScrub.ts", "app/pro/learn/AskTutor.tsx", "app/pro/learn/TutorChat.tsx"]);
  });
});

describe("what the tutor is told about the topic", () => {
  it("covers every topic, inside the route's limit", () => {
    expect(topics.length).toBe(105);
    for (const t of topics) {
      const text = topicTeaching(t);
      expect(text.length).toBeGreaterThan(200);
      expect(text.length).toBeLessThanOrEqual(TEACHING_LIMIT);
      expect(text).toContain(t.learn[0].heading);
    }
  });

  it("leaves out the checks and the explain-back model answer", () => {
    for (const t of topics) {
      const text = topicTeaching(t);
      for (const q of t.check.quiz) expect(text, t.id).not.toContain(q.q);
      const model = Array.isArray(t.check.explain.modelAnswer) ? t.check.explain.modelAnswer : [t.check.explain.modelAnswer];
      for (const m of model) if (m.length > 40) expect(text, t.id).not.toContain(m);
      expect(text).not.toMatch(/strong answer/i);
    }
  });

  it("shows on Learn, See and Try only (Check has the tutor already)", () => {
    const t = topics[0];
    expect(askTutorStage(t, "learn", 1)).toBe(`Learn, idea 2 of ${t.learn.length}: ${t.learn[1].heading}`);
    expect(askTutorStage(t, "see", 0)).toBe("See: the real cases");
    expect(askTutorStage(t, "try", 0)).toBe(`Try, the hands-on lab: ${t.lab.title}`);
    for (const p of ["intro", "check", "done"] as const) expect(askTutorStage(t, p, 0)).toBeNull();
  });
});

describe("the Ask the tutor control", () => {
  it("is a named button that opens a dialog", () => {
    const html = renderToStaticMarkup(createElement(AskTutor, { lesson: { title: "A topic", teaching: "x".repeat(300) }, stage: "Learn" }));
    expect(html).toContain('aria-label="Ask the tutor"');
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain('role="dialog"');
  });

  it("says plainly when the day's allowance is used, or the tutor is away", () => {
    expect(askTutorError(429, "You have used today's tutor allowance. It is back tomorrow, and your progress is saved.").text).toMatch(/used today's tutor allowance/);
    expect(askTutorError(429).text).toMatch(/used today's tutor allowance/);
    expect(askTutorError(401).signIn).toBe(true);
    expect(askTutorError(500).text).toMatch(/not available just now/);
  });
});

describe("Ask the tutor docked on the Extension page (UAT 12-28)", () => {
  const css = readFileSync(join(ROOT, "app/pro/learn/ask-tutor.css"), "utf8");
  const extCss = readFileSync(join(ROOT, "app/pro/learn/extension.css"), "utf8");
  it("has no dark overlay and no visible scroll bars when docked", () => {
    expect(css).toMatch(/\.pro-ask\[data-dock\]\s*\{[^}]*background:\s*transparent/);
    expect(css).toMatch(/\.pro-ask\[data-dock\] \.pro-ask-log,\s*\n?\s*\.pro-ask\[data-dock\] \.pro-ask-form textarea\s*\{[^}]*scrollbar-width:\s*none/);
  });
  it("makes room on a wide screen so the site notes stay in view, and carries them in the panel when narrower", () => {
    expect(extCss).toMatch(/\.pxt\[data-ask\]\s*\{\s*padding-right:/);
    const player = readFileSync(join(ROOT, "app/pro/learn/ExtensionPlayer.tsx"), "utf8");
    expect(player).toMatch(/<AskTutor[^>]*\bdock\b/);
    expect(player).toContain("pxt-ask-notes");
  });
  it("is docked only on the Extension page: topic screens keep the overlay panel", () => {
    const lesson = readFileSync(join(ROOT, "app/pro/learn/LessonPlayer.tsx"), "utf8");
    expect(lesson).toMatch(/<AskTutor\b/);
    expect(lesson).not.toMatch(/<AskTutor[^>]*\bdock\b/);
    // Closed, it renders only its button either way.
    const closed = renderToStaticMarkup(createElement(AskTutor, { lesson: { title: "T", teaching: "x" }, stage: "s", dock: true }));
    expect(closed).toContain("pro-ask-btn");
    expect(closed).not.toContain("pro-ask-panel");
  });
});
