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
