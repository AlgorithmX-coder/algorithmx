/* Desk Ready's account save: the rules, with no browser, no React and no
 * database, so the client (learn/progress.ts), the route
 * (app/api/desk/progress) and the tests all share them.
 *
 * What is kept on the account, beside the list of finished ids:
 *   - a place in each rebuilt module: the beat on screen, the furthest beat
 *     reached, and when the learner got there (ms since 1970, their clock);
 *   - the module they were last in, for "Carry on" on the course home.
 *
 * How two copies (this browser and the account) become one:
 *   - the furthest beat reached always wins, so no work is ever lost;
 *   - the beat to reopen is the newer of the two; a copy saved before
 *     times were kept (at 0) cannot be compared, so the further beat wins;
 *   - the module last in follows the same rule: newer wins, and without
 *     times the one further through the course wins.
 * A module finished in either copy counts as finished: its "m5done" id is
 * in the finished list, which already merges as a union. */

export type Pos = { beat: number; reached: number; at: number };
export type LastAt = { id: string; at: number };
export type Places = { positions: Record<string, Pos>; last: LastAt | null };

/** A rebuilt module's id, "m0" to "m13". */
export const DESK_UNIT = /^m(1[0-3]|[0-9])$/;
/** The account row holding the module last in. */
export const LAST_UNIT = "last";
/** No module has anywhere near this many beats; bigger is not a place. */
export const MAX_BEAT = 200;

const okInt = (n: unknown, max: number): n is number => typeof n === "number" && Number.isInteger(n) && n >= 0 && n <= max;
const okAt = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0;

/** One stored place, or null if it is not one. */
export function cleanPos(v: unknown): Pos | null {
  if (!v || typeof v !== "object") return null;
  const p = v as Partial<Pos>;
  if (!okInt(p.beat, MAX_BEAT) || !okInt(p.reached, MAX_BEAT)) return null;
  return { beat: p.beat, reached: Math.max(p.reached, 0), at: okAt(p.at) ? Math.floor(p.at) : 0 };
}

export function samePos(a: Pos | null, b: Pos | null): boolean {
  if (!a || !b) return a === b;
  return a.beat === b.beat && a.reached === b.reached;
}

/** One module's place from both copies. */
export function mergePos(local: Pos | null, server: Pos | null): Pos | null {
  if (!local) return server ? { ...server } : null;
  if (!server) return { ...local };
  const reached = Math.max(local.reached, server.reached);
  const timed = local.at > 0 && server.at > 0;
  const beat = timed ? (local.at > server.at ? local.beat : local.at < server.at ? server.beat : Math.max(local.beat, server.beat)) : Math.max(local.beat, server.beat);
  return { beat, reached, at: Math.max(local.at, server.at) };
}

/** The module last in, from both copies. `order` is the course order. */
export function mergeLast(local: LastAt | null, server: LastAt | null, order: readonly string[]): LastAt | null {
  if (!local) return server ? { ...server } : null;
  if (!server) return { ...local };
  if (local.at > 0 && server.at > 0 && local.at !== server.at) return local.at > server.at ? { ...local } : { ...server };
  const further = order.indexOf(local.id) >= order.indexOf(server.id) ? local : server;
  return { id: further.id, at: Math.max(local.at, server.at) };
}

/** A whole sync: what this browser keeps (`here`) and what goes up to the
 *  account because the account does not have it yet (`up`, `upLast`). */
export type PlacesPlan = { here: Places; up: (Pos & { mod: string })[]; upLast: LastAt | null };

export function planPlaces(local: Places, server: Places, order: readonly string[]): PlacesPlan {
  const ids = new Set([...Object.keys(local.positions), ...Object.keys(server.positions)]);
  const positions: Record<string, Pos> = {};
  const up: (Pos & { mod: string })[] = [];
  for (const mod of ids) {
    if (!DESK_UNIT.test(mod)) continue;
    const s = server.positions[mod] ?? null;
    const m = mergePos(local.positions[mod] ?? null, s);
    if (!m) continue;
    positions[mod] = m;
    if (!samePos(m, s)) up.push({ mod, ...m });
  }
  const last = mergeLast(local.last, server.last, order);
  const upLast = last && last.id !== server.last?.id ? last : null;
  return { here: { positions, last }, up, upLast };
}

/** The account's places as the route sends them, or null when the route
 *  could not read them (then this browser's copy simply stands). */
export function parseServerPlaces(body: unknown): Places | null {
  if (!body || typeof body !== "object") return null;
  const b = body as { positions?: unknown; last?: unknown };
  if (!b.positions || typeof b.positions !== "object" || Array.isArray(b.positions)) return null;
  const positions: Record<string, Pos> = {};
  for (const [mod, v] of Object.entries(b.positions as Record<string, unknown>)) {
    const p = cleanPos(v);
    if (p && DESK_UNIT.test(mod)) positions[mod] = p;
  }
  const l = b.last as Partial<LastAt> | null | undefined;
  const last = l && typeof l.id === "string" && DESK_UNIT.test(l.id) ? { id: l.id, at: okAt(l.at) ? Math.floor(l.at) : 0 } : null;
  return { positions, last };
}

/* ── what is waiting to go up ─────────────────────────────────────── */

export type Outbox = { ids: string[]; positions: Record<string, Pos>; last: LastAt | null };
export const emptyOutbox = (): Outbox => ({ ids: [], positions: {}, last: null });
export const outboxEmpty = (o: Outbox) => o.ids.length === 0 && Object.keys(o.positions).length === 0 && o.last === null;

/** Two outboxes folded into one, so a batch that failed can go back in
 *  front of what was queued since without losing either. The server merges
 *  the same way, so sending the fold is the same as sending both. */
export function foldOutbox(older: Outbox, newer: Outbox): Outbox {
  const ids = [...older.ids, ...newer.ids.filter((id) => !older.ids.includes(id))];
  const positions: Record<string, Pos> = { ...older.positions };
  for (const [mod, p] of Object.entries(newer.positions)) positions[mod] = mergePos(older.positions[mod] ?? null, p) as Pos;
  const last = !older.last ? newer.last : !newer.last ? older.last : newer.last.at >= older.last.at ? newer.last : older.last;
  return { ids, positions, last };
}

/** The request body for POST /api/desk/progress. */
export function outboxBody(o: Outbox): { ids?: string[]; positions?: (Pos & { mod: string })[]; last?: LastAt } {
  const positions = Object.entries(o.positions).map(([mod, p]) => ({ mod, ...p }));
  return { ...(o.ids.length ? { ids: o.ids } : {}), ...(positions.length ? { positions } : {}), ...(o.last ? { last: o.last } : {}) };
}

/* ── sending, with retries ─────────────────────────────────────────── */

export type SendOutcome = "ok" | "retry" | "drop";

/** A server error, a timeout or a rate limit is worth another try. Any
 *  other refusal (signed out, a bad request) says the same every time. */
export function classifyStatus(status: number): SendOutcome {
  if (status >= 200 && status < 300) return "ok";
  if (status === 408 || status === 429 || status >= 500) return "retry";
  return "drop";
}

/** Send, trying again after a growing wait while the answer is "retry" (a
 *  network failure counts as retry). Stops early when `stop` says so, for
 *  "Start the whole course again". Returns the last outcome. */
export async function sendWithRetry(
  send: () => Promise<SendOutcome>,
  opts: { attempts?: number; waitMs?: (attempt: number) => number; sleep?: (ms: number) => Promise<void>; stop?: () => boolean } = {},
): Promise<SendOutcome> {
  const attempts = opts.attempts ?? 4;
  const waitMs = opts.waitMs ?? ((n) => 1000 * 2 ** (n - 1));
  const sleep = opts.sleep ?? ((ms) => new Promise<void>((r) => setTimeout(r, ms)));
  let last: SendOutcome = "retry";
  for (let i = 0; i < attempts; i++) {
    if (i > 0) await sleep(waitMs(i));
    if (opts.stop?.()) return "drop";
    try {
      last = await send();
    } catch {
      last = "retry";
    }
    if (last !== "retry") return last;
  }
  return last;
}
