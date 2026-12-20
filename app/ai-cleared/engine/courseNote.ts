/* The footer's line about practice data, on the course pages.
 * Every course but the AI Fluent library: all invented.
 * The AI Fluent library (edition 2): the last module, Your own job, works
 * on a job of the learner's own, with placeholders for real details. */
export const COURSE_NOTE = "Nothing in the course is real data, and practice chats are never stored.";
export const LIBRARY_COURSE_NOTE = "Every company, person and message in the practices is invented. In the last module you work on a job of your own, with [client name] in place of real details.";

/** The line for a course page: the library's on AI Fluent edition 2. */
export function courseNoteFor(library: boolean): string {
  return library ? LIBRARY_COURSE_NOTE : COURSE_NOTE;
}
