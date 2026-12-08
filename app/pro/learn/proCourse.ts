/* What finishing Cyber Pro means, in one place, so the course hub and the
 * certificate count the same thing. Pure data: no Prisma, no React, so the
 * client hub and the server certificate can both import it.
 *
 * Topic ids per module number, matching the topic ids in each module (and in
 * ProProgress). Every module is m{n}t1..5 except Module 3 (its content lives
 * in week01, so w1t*) and Module 18 (the Code Lab, which has no topics and
 * records one completion, m18t1, when every challenge is solved). A module
 * counts as done when all of its ids are done; the course is finished when
 * every module is. */

export const PRO_MODULE_COUNT = 22;

export function moduleTopicIds(n: number): string[] {
  if (n === 18) return ["m18t1"];
  const prefix = n === 3 ? "w1" : `m${n}`;
  return [1, 2, 3, 4, 5].map((k) => `${prefix}t${k}`);
}

/** Every id the whole course needs, in module order. */
export const PRO_TOPIC_IDS: readonly string[] = Array.from({ length: PRO_MODULE_COUNT }, (_, i) => moduleTopicIds(i + 1)).flat();

/** Whether a set of finished topic ids is the whole course. */
export function isProCourseFinished(done: Iterable<string>): boolean {
  const have = new Set(done);
  return PRO_TOPIC_IDS.every((id) => have.has(id));
}

/* The study time the lessons themselves state, summed over every topic of
 * every module (proCourse.test.ts adds them up from the lessons and checks
 * this). The Code Lab gives no time of its own, so it is not counted. */
export const PRO_TOPIC_MINUTES = 1715;
