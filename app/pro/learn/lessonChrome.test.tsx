import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import LessonPlayer from "./LessonPlayer";
import module01 from "../lessons/module01";
import module22 from "../lessons/module22";
import type { LessonPhase, TopicManifest } from "./types";

/* The lesson's own chrome, the same on every module: rendered on the server
 * at each stage, as a learner opening a topic would first see it. */
function html(topic: TopicManifest, phase: LessonPhase, extra: Record<string, unknown> = {}) {
  return renderToStaticMarkup(
    <LessonPlayer lesson={topic} topicIndex={0} topicCount={5} initial={{ phase, learnIdx: 0, didTry: false, tryScore: null, explainDraft: "", quizAnswers: topic.check.quiz.map(() => null), quizWrong: topic.check.quiz.map(() => []) }} onExit={() => {}} {...extra} />,
  );
}
const STAGES: LessonPhase[] = ["intro", "learn", "see", "try", "check", "done"];

describe("Course home link", () => {
  it("is in the header at every stage, on every module", () => {
    for (const topic of [module01.topics[0], module22.topics[0]]) for (const phase of STAGES) {
      const out = html(topic, phase);
      expect(out, `${topic.id} ${phase}`).toMatch(/<a href="\/pro\/course" class="pro-home" aria-label="Course home">/);
    }
  });
  it("keeps the back arrow to the module", () => {
    expect(html(module01.topics[0], "learn")).toContain(module01.weekLabel);
  });
});

describe("Contents", () => {
  const contents = module01.topics.map((t, i) => ({ title: t.title, done: i === 1, started: false }));
  it("lists every topic of the module as a link, and the open topic's stages and ideas", () => {
    const out = html(module01.topics[0], "see", { contents, onOpenTopic: () => {} });
    expect(out).toContain(">Contents</h2>");
    for (const t of module01.topics.slice(1)) expect(out).toContain(t.title);
    /* topics 2 to 5 are buttons, whether finished or not */
    expect(out.match(/<button type="button" class="pro-toc-row">(?:(?!<\/button>).)*pro-toc-t/g)?.length).toBe(module01.topics.length - 1);
    /* Learn ideas by their headings */
    for (const c of module01.topics[0].learn) expect(out).toContain(c.heading);
  });
  it("keeps stages not yet reached as text, not links", () => {
    const out = html(module01.topics[0], "see", { contents, onOpenTopic: () => {} });
    expect(out).toContain("not reached yet");
    expect((out.match(/data-dim=""><span/g) ?? []).length).toBe(2); // Try and Check
  });
  it("shows the phone's Contents button inside a lesson, not on the intro", () => {
    expect(html(module01.topics[0], "learn", { contents })).toContain('class="pro-head-btn pro-contents-btn"');
    expect(html(module01.topics[0], "intro", { contents })).not.toContain('class="pro-head-btn pro-contents-btn"');
  });
});

describe("Theory and Interactive labels", () => {
  const contents = module01.topics.map((t) => ({ title: t.title, done: false, started: false }));
  it("label Learn and See as theory, Try and Check as interactive", async () => {
    const { STAGE_KIND } = await import("./stageKinds");
    expect(STAGE_KIND).toEqual({ learn: "theory", see: "theory", try: "interactive", check: "interactive" });
  });
  it("appear on the intro's four step cards", () => {
    const out = html(module01.topics[0], "intro");
    expect(out.match(/data-kind="theory"/g)?.length).toBe(2);
    expect(out.match(/data-kind="interactive"/g)?.length).toBe(2);
  });
  it("appear beside each stage in the contents and in the phone strip", () => {
    const out = html(module01.topics[0], "learn", { contents });
    /* contents: 2 + 2; phone strip: 1 + 1 */
    expect(out.match(/data-kind="theory"/g)?.length).toBe(3);
    expect(out.match(/data-kind="interactive"/g)?.length).toBe(3);
  });
});

describe("terminal and code panels", () => {
  const at = (topic: TopicManifest, learnIdx: number) => renderToStaticMarkup(
    <LessonPlayer lesson={topic} topicIndex={0} topicCount={5} initial={{ phase: "learn", learnIdx, didTry: false, tryScore: null, explainDraft: "", quizAnswers: topic.check.quiz.map(() => null), quizWrong: topic.check.quiz.map(() => []) }} />,
  );
  it("render a terminal with a $ prompt and a Copy button per command", () => {
    const out = at(module22.topics[0], 1);
    expect(out).toContain('data-kind="terminal"');
    expect(out.match(/aria-label="Copy the command: /g)?.length).toBe(2);
  });
  it("render a code panel with its title and one Copy button", async () => {
    const module09 = (await import("../lessons/module09")).default;
    const out = at(module09.topics[1], 1);
    expect(out).toContain('data-kind="code"');
    expect(out).toContain('aria-label="Copy the SQL code"');
    expect(out).not.toContain("Copy the command");
  });
});
