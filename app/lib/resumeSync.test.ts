import { describe, expect, it } from "vitest";
import { createResumeSync, type Outgoing, type ResumeRead, type ResumeSyncDeps } from "./resumeSync";
import { incomingWins, storedStamp, cleanSid } from "./resumePoint";

/* The shared save and resume used by Explorers, Ops and Pro: a failed read
 * is never "no save", a failed write is never "delivered", and which save is
 * newest never depends on one device's clock against another's. */

type Snap = { step: number };

/** A fake account save for one unit, applying the same rule as the SQL. */
function fakeAccount(initial: { state: Snap; at: number; sid: string | null } | null = null) {
  let row = initial;
  let readFails = 0;
  let writeFails = 0;
  let clearFails = 0;
  const writes: Outgoing[] = [];
  let reads = 0;
  let clears = 0;
  return {
    get row() {
      return row;
    },
    writes,
    get reads() {
      return reads;
    },
    get clears() {
      return clears;
    },
    failReads: (n: number) => void (readFails = n),
    failWrites: (n: number) => void (writeFails = n),
    failClears: (n: number) => void (clearFails = n),
    read: async (): Promise<ResumeRead> => {
      reads += 1;
      if (readFails > 0) {
        readFails -= 1;
        return { signedIn: true, point: null, failed: true };
      }
      return { signedIn: true, point: row ? { state: row.state, label: `step ${row.state.step}` } : null };
    },
    write: async (o: Outgoing) => {
      writes.push(o);
      if (writeFails > 0) {
        writeFails -= 1;
        return { signedIn: true, ok: false, failed: true };
      }
      if (incomingWins(row ? { at: row.at, sid: row.sid } : null, { at: o.at, sid: o.sid })) row = { state: o.state as Snap, at: o.at, sid: o.sid };
      return { signedIn: true, ok: true };
    },
    clear: async () => {
      clears += 1;
      if (clearFails > 0) {
        clearFails -= 1;
        return { signedIn: true, failed: true };
      }
      row = null;
      return { signedIn: true };
    },
  };
}

function makeSync(acct: ReturnType<typeof fakeAccount>, extra: Partial<ResumeSyncDeps<Snap>> = {}) {
  let t = 1000;
  return createResumeSync<Snap>({
    course: "explorers",
    unit: "case04",
    sid: "pageaaaa01",
    read: acct.read,
    write: acct.write,
    clear: acct.clear,
    local: { read: () => null, write: () => undefined },
    stamp: () => ++t,
    wait: () => Promise.resolve(),
    readDelays: [1, 1],
    laterReadDelays: [],
    writeDelays: [1, 1],
    ...extra,
  });
}

const flush = () => new Promise((r) => setTimeout(r, 0));

describe("resume sync: reading", () => {
  it("retries a failed read and then offers the account's save", async () => {
    const acct = fakeAccount({ state: { step: 14 }, at: 5, sid: "otherpage1" });
    acct.failReads(2);
    const sync = makeSync(acct);
    const r = await sync.load();
    expect(acct.reads).toBe(3);
    expect(r).toEqual({ point: { state: { step: 14 }, label: "step 14" }, readOk: true });
    expect(sync.mode()).toBe("open");
  });

  it("a read that keeps failing does not wipe an existing save: new places are held, not sent", async () => {
    const acct = fakeAccount({ state: { step: 14 }, at: 5, sid: "otherpage1" });
    acct.failReads(99);
    const sync = makeSync(acct);
    const r = await sync.load();
    expect(r).toEqual({ point: null, readOk: false });
    expect(sync.mode()).toBe("held");
    sync.save({ step: 1 });
    sync.save({ step: 2 });
    await flush();
    expect(acct.writes).toEqual([]);
    expect(sync.unconfirmed()).toBeNull(); // nothing for the closing-tab send either
    expect(acct.row?.state).toEqual({ step: 14 });
  });

  it("when a later read finds the save, it is kept and this page leaves it alone", async () => {
    const acct = fakeAccount({ state: { step: 14 }, at: 5, sid: "otherpage1" });
    acct.failReads(3);
    const sync = makeSync(acct);
    await sync.load();
    sync.save({ step: 2 });
    sync.retry(); // back online: read again
    await flush();
    expect(sync.mode()).toBe("kept");
    sync.save({ step: 3 });
    await flush();
    expect(acct.writes).toEqual([]);
    expect(acct.row?.state).toEqual({ step: 14 });
  });

  it("when a later read finds no save, the newest held place is sent", async () => {
    const acct = fakeAccount(null);
    acct.failReads(3);
    const sync = makeSync(acct);
    await sync.load();
    sync.save({ step: 2 });
    sync.save({ step: 3 });
    sync.retry();
    await flush();
    await flush();
    expect(sync.mode()).toBe("open");
    expect(acct.writes.map((w) => (w.state as Snap).step)).toEqual([3]);
    expect(acct.row?.state).toEqual({ step: 3 });
  });

  it("a thrown read (network, new deploy) counts as a failure, not as signed out", async () => {
    const acct = fakeAccount({ state: { step: 9 }, at: 5, sid: null });
    let first = true;
    const sync = makeSync(acct, {
      read: async () => {
        if (first) {
          first = false;
          throw new Error("Failed to fetch");
        }
        return acct.read();
      },
      local: { read: () => ({ state: { step: 1 }, label: "browser copy" }), write: () => undefined },
    });
    const r = await sync.load();
    expect(r.point?.state).toEqual({ step: 9 });
    expect(sync.signedIn()).toBe(true);
  });

  it("brings an old browser-only save up to an account that has none", async () => {
    const acct = fakeAccount(null);
    let dropped = false;
    const sync = makeSync(acct, { legacy: () => ({ state: { step: 4 }, label: "old" }), dropLegacy: () => void (dropped = true) });
    const r = await sync.load();
    await flush();
    expect(r.point?.state).toEqual({ step: 4 });
    expect(dropped).toBe(true);
    expect(acct.row?.state).toEqual({ step: 4 });
  });

  it("marks the carried-over save as legacy, and the learner's own next move as not (the weekly streak counts only moves)", async () => {
    const acct = fakeAccount(null);
    const sync = makeSync(acct, { legacy: () => ({ state: { step: 4 }, label: "old" }) });
    await sync.load();
    await flush();
    expect(acct.writes.map((w) => w.legacy)).toEqual([true]);
    sync.save({ step: 5 });
    await flush();
    expect(acct.writes.map((w) => w.legacy)).toEqual([true, undefined]);
    expect(acct.row?.state).toEqual({ step: 5 });
  });

  it("an account save out of date (the unit changed since) starts the unit fresh, and never brings back an older browser copy", async () => {
    const acct = fakeAccount(null);
    let dropped = false;
    const sync = makeSync(acct, {
      read: async () => ({ signedIn: true, point: null, stale: true }),
      legacy: () => ({ state: { step: 4 }, label: "old" }),
      dropLegacy: () => void (dropped = true),
    });
    const r = await sync.load();
    await flush();
    expect(r).toEqual({ point: null, readOk: true });
    expect(dropped).toBe(true);
    expect(acct.writes).toEqual([]);
    // the fresh start saves normally from here on
    expect(sync.mode()).toBe("open");
    sync.save({ step: 1 });
    await flush();
    expect(acct.row?.state).toEqual({ step: 1 });
  });
});

describe("resume sync: writing", () => {
  it("a failed write is retried until the server has it", async () => {
    const acct = fakeAccount(null);
    const sync = makeSync(acct);
    await sync.load();
    acct.failWrites(2);
    sync.save({ step: 5 });
    await flush();
    await flush();
    expect(acct.writes.length).toBe(3);
    expect(acct.row?.state).toEqual({ step: 5 });
    expect(sync.unconfirmed()).toBeNull();
  });

  it("a write that fails every try stays unconfirmed for the closing-tab send and goes on the next retry", async () => {
    const acct = fakeAccount(null);
    const sync = makeSync(acct);
    await sync.load();
    acct.failWrites(3);
    sync.save({ step: 6 });
    await flush();
    await flush();
    expect(acct.row).toBeNull();
    expect((sync.unconfirmed()?.state as Snap).step).toBe(6);
    sync.retry();
    await flush();
    expect(acct.row?.state).toEqual({ step: 6 });
    expect(sync.unconfirmed()).toBeNull();
  });

  it("a thrown write is retried too", async () => {
    const acct = fakeAccount(null);
    let n = 0;
    const sync = makeSync(acct, {
      write: async (o) => {
        n += 1;
        if (n === 1) throw new Error("Failed to fetch");
        return acct.write(o);
      },
    });
    await sync.load();
    sync.save({ step: 7 });
    await flush();
    await flush();
    expect(acct.row?.state).toEqual({ step: 7 });
  });

  it("a clear that fails is tried again, and never wipes a place saved after it", async () => {
    const acct = fakeAccount({ state: { step: 3 }, at: 5, sid: null });
    const sync = makeSync(acct);
    await sync.load();
    acct.failClears(1);
    await sync.clear();
    await flush();
    await flush();
    expect(acct.row).toBeNull();
    expect(acct.clears).toBe(2);

    acct.failClears(1);
    await sync.clear();
    sync.save({ step: 1 }); // started again straight away
    await flush();
    await flush();
    expect(acct.row?.state).toEqual({ step: 1 });
  });

  it("clearing lets a page that could not read its save finish the unit", async () => {
    const acct = fakeAccount({ state: { step: 3 }, at: 5, sid: null });
    acct.failReads(99);
    const sync = makeSync(acct);
    await sync.load();
    await sync.clear();
    expect(acct.row).toBeNull();
    expect(sync.mode()).toBe("open");
  });
});

describe("which save is newest", () => {
  it("orders saves from one page by that page's own sequence", () => {
    expect(incomingWins({ at: 10, sid: "pageaaaa01" }, { at: 9, sid: "pageaaaa01" })).toBe(false);
    expect(incomingWins({ at: 10, sid: "pageaaaa01" }, { at: 11, sid: "pageaaaa01" })).toBe(true);
  });

  it("lets a save from another page or device win on arrival, whatever its clock says", () => {
    // The laptop's clock ran an hour fast; the phone's later save still wins.
    const laptop = { at: Date.UTC(2026, 11, 11, 11), sid: "laptop0001" };
    const phone = { at: Date.UTC(2026, 11, 11, 10, 5), sid: "phone00001" };
    expect(incomingWins(laptop, phone)).toBe(true);
  });

  it("falls back to the old rule for a save that names no page", () => {
    expect(incomingWins({ at: 10, sid: "pageaaaa01" }, { at: 9, sid: null })).toBe(false);
    expect(incomingWins({ at: 10, sid: null }, { at: 12, sid: null })).toBe(true);
    expect(incomingWins(null, { at: 1, sid: null })).toBe(true);
  });

  it("reads the stamp back from a stored row, and only accepts a plain page id", () => {
    expect(storedStamp({ __rp: 1, at: 42, sid: "pageaaaa01", s: {} })).toEqual({ at: 42, sid: "pageaaaa01" });
    expect(storedStamp({ __rp: 1, at: 42, s: {} })).toEqual({ at: 42, sid: null });
    expect(storedStamp({ step: 3 })).toEqual({ at: 0, sid: null });
    expect(cleanSid("x'; drop")).toBeNull();
    expect(cleanSid("short")).toBeNull();
  });
});
