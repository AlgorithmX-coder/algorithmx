import type { LessonManifest, LessonPhase } from "./types";
import type { ExtensionManifest } from "../extensions/types";

/* What "Ask the tutor" sends with a question: the topic's teaching, and where
 * in the topic the learner is. Pure, so it is tested on its own
 * (askTutor.test.ts).
 *
 * The teaching is the topic's Learn ideas, its key terms, its real cases in
 * brief and its lab's steps: what is already on the learner's screen. It
 * leaves out the quick checks and the explain-back model answer, so the tutor
 * explains the topic and is never handed the checks to pass on. Nothing about
 * the learner is in it. Kept under the tutor route's 10,000 character limit. */

export const TEACHING_LIMIT = 9900;

export function topicTeaching(lesson: LessonManifest): string {
  const parts: string[] = lesson.learn.map((c) => {
    const bits = [c.heading, c.body.join(" ")];
    if (c.examples?.length) bits.push(`Examples: ${c.examples.join("; ")}`);
    if (c.analogy) bits.push(`Analogy: ${c.analogy.plain} (the real term is ${c.analogy.realTerm}).`);
    return bits.join("\n");
  });
  if (lesson.glossary?.length) parts.push(`Key terms: ${lesson.glossary.map((g) => `${g.term} = ${g.definition}`).join("; ")}`);
  if (lesson.cases.length) {
    parts.push(`Real cases in this topic: ${lesson.cases.map((c) => `${c.org} (${c.year}): ${c.headline}. The missed measure: ${c.theMissedMeasure}`).join(" | ")}`);
  }
  parts.push(`The hands-on lab, "${lesson.lab.title}": ${lesson.lab.prompts.join(" ")}`);
  return parts.join("\n\n").slice(0, TEACHING_LIMIT);
}

/** Where the learner is, in a few words, or null on a screen without the button. */
export function askTutorStage(lesson: LessonManifest, phase: LessonPhase, learnIdx: number): string | null {
  if (phase === "learn") {
    const card = lesson.learn[learnIdx];
    return card ? `Learn, idea ${learnIdx + 1} of ${lesson.learn.length}: ${card.heading}`.slice(0, 300) : "Learn";
  }
  if (phase === "see") return "See: the real cases";
  if (phase === "try") return `Try, the hands-on lab: ${lesson.lab.title}`.slice(0, 300);
  return null;
}

/* For a module Extension: the brief, the site notes and what each task asks,
 * which is what is already on the learner's screen. It leaves out every
 * answer (the marking data, the "Stuck?" worked answers and the model
 * opening), so the tutor explains and is never handed the answers. */
export function extensionTeaching(ext: ExtensionManifest): string {
  const parts: string[] = [
    `A practice exercise after Module ${ext.module}: "${ext.title}". ${ext.intro}`,
    `The brief (${ext.brief.from.toLowerCase()}): ${ext.brief.quote} ${ext.brief.note}`,
    `The site notes: ${ext.notes.items.map((n) => `${n.lead}${n.text.startsWith(":") ? "" : " "}${n.text}`).join(" ")}`,
    ...ext.tasks.map((t, i) => `Task ${i + 1}, ${t.title}: ${t.summary}`),
  ];
  return parts.join("\n\n").slice(0, TEACHING_LIMIT);
}

/** Where in the extension the learner is. */
export function extensionStage(ext: ExtensionManifest, taskIdx: number): string {
  const t = ext.tasks[taskIdx];
  return (t ? `Extension task ${taskIdx + 1} of ${ext.tasks.length}: ${t.title}` : "Extension").slice(0, 300);
}
