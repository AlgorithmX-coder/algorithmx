/* Which Desk Ready modules are rebuilt so far, in course order. Shared by
 * the module pages (/desk-ready/mN renders the rebuilt module when its id
 * is here, otherwise the first version), the course home and the wrap-up's
 * "what's next" link. Pure data: safe on the server and in tests. */

/** The course home: where sign-in lands and "Back to all modules" goes. */
export const COURSE_HOME = "/desk-ready/course";

export const V2_READY = ["m0", "m1", "m2", "m3", "m4", "m5", "m6", "m7", "m8", "m9", "m10", "m11", "m12", "m13"] as const;
export type V2Id = (typeof V2_READY)[number];

export const isV2 = (id: string): id is V2Id => (V2_READY as readonly string[]).includes(id);

/** Where a module lives. One address for every module, rebuilt or not. */
export const moduleHref = (id: string) => `/desk-ready/${id}`;
