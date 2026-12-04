/* Which Desk Ready modules are on v2 so far, in course order. Shared by the
 * route (which 404s anything else), the v2 home and the wrap-up's "what's
 * next" link. Pure data: safe on the server and in tests. */

export const V2_HOME = "/desk-ready/v2";

export const V2_READY = ["m0", "m1", "m2", "m3", "m4", "m5", "m6", "m7", "m8"] as const;
export type V2Id = (typeof V2_READY)[number];

export const isV2 = (id: string): id is V2Id => (V2_READY as readonly string[]).includes(id);

/** Where a module lives: on v2 when it has moved, otherwise v1's page. */
export const moduleHref = (id: string) => (isV2(id) ? `${V2_HOME}/${id}` : `/desk-ready/${id}`);
