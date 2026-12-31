import { beforeEach, describe, expect, it, vi } from "vitest";

/* The Cyber Heroes lesson saves through this route. It must save for the
 * account's own child only (the body names a week, never a child), answer
 * with the week's saved place, and wipe one week on "Start this week
 * again". */

const m = vi.hoisted(() => ({
  userId: "family-1" as string | null,
  childId: "child-1" as string | null,
  upsertProgress: vi.fn(),
  resetWeekProgress: vi.fn(),
  recordLearningDay: vi.fn(),
}));

/* The learner holds the course; who does not is app/lib/courseHolderRoutes.test.ts. */
vi.mock("@/app/lib/courseHolder", async (importOriginal) => ({ ...(await importOriginal<typeof import("@/app/lib/courseHolder")>()), holdsCourse: vi.fn(async () => true) }));
vi.mock("@/app/lib/auth", () => ({
  auth: async () => (m.userId ? { user: { id: m.userId } } : null),
}));
vi.mock("@/app/lib/progressService", () => ({
  resolveActiveChildProfileId: async () => m.childId,
  upsertProgress: m.upsertProgress,
  resetWeekProgress: m.resetWeekProgress,
}));

vi.mock("@/app/lib/learningDays", () => ({ recordLearningDay: m.recordLearningDay }));

import { DELETE, POST } from "./route";
import heroesStamps from "@/app/lib/contentStamps/cyber-heroes.json";

const URL_BASE = "http://localhost/api/heroes-progress";
const post = (body: unknown, headers: Record<string, string> = {}) =>
  POST(new Request(URL_BASE, { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body), headers }));

describe("/api/heroes-progress", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    m.userId = "family-1";
    m.childId = "child-1";
    m.upsertProgress.mockImplementation(async (input: { week: number; screen: number; stars: number; xp: number; completed: boolean }) => ({
      ok: true,
      row: { week: input.week, screen: input.screen, stars: input.stars, xp: input.xp, completedAt: input.completed ? new Date() : null },
    }));
    m.resetWeekProgress.mockResolvedValue({ ok: true });
  });

  it("saves the week for the account's own child and answers with the saved place", async () => {
    const res = await post({ week: 3, screen: 7, stars: 2, xp: 140, completed: false, childProfileId: "someone-else" });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ week: 3, screen: 7, stars: 2, xp: 140, completed: false });
    expect(m.upsertProgress).toHaveBeenCalledWith(
      expect.objectContaining({ userId: "family-1", childProfileId: "child-1", productSlug: "cyber-heroes", week: 3, screen: 7, stars: 2, xp: 140, completed: false }),
    );
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });

  it("reads a sendBeacon body (a Blob, any content type)", async () => {
    const res = await post(JSON.stringify({ week: 2, screen: 4, stars: 0, xp: 60, completed: false }), { "Content-Type": "text/plain" });
    expect(res.status).toBe(200);
    expect(m.upsertProgress).toHaveBeenCalledWith(expect.objectContaining({ week: 2, screen: 4 }));
  });

  it("clamps out-of-range numbers instead of trusting them", async () => {
    await post({ week: 1, screen: 9999, stars: 12, xp: -5, completed: "yes" });
    expect(m.upsertProgress).toHaveBeenCalledWith(expect.objectContaining({ week: 1, screen: 200, stars: 3, xp: 0, completed: false }));
  });

  it("refuses a missing or broken week, signed out, no child, and a cross-site request", async () => {
    expect((await post({ screen: 1 })).status).toBe(400);
    expect((await post("not json")).status).toBe(400);
    expect((await post({ week: 1, screen: 1 }, { "sec-fetch-site": "cross-site" })).status).toBe(403);
    m.childId = null;
    expect((await post({ week: 1, screen: 1 })).status).toBe(404);
    m.userId = null;
    expect((await post({ week: 1, screen: 1 })).status).toBe(401);
    expect(m.upsertProgress).not.toHaveBeenCalled();
  });

  it("counts today for the weekly streak when a screen, boss or week is finished", async () => {
    await post({ week: 1, screen: 0, stars: 3, xp: 10, completed: false }); // first screen finished
    await post({ week: 1, screen: 0, stars: 2, xp: 0, completed: true }); // boss won
    expect(m.recordLearningDay).toHaveBeenCalledTimes(2);
    expect(m.recordLearningDay).toHaveBeenCalledWith("family-1", "heroes", "child-1");
  });

  it("does not count opening a week (the all-zero call)", async () => {
    await post({ week: 4, screen: 0, stars: 0, xp: 0, completed: false });
    expect(m.upsertProgress).toHaveBeenCalled();
    expect(m.recordLearningDay).not.toHaveBeenCalled();
  });

  it("does not count a save that failed", async () => {
    m.upsertProgress.mockResolvedValue({ ok: false, error: { kind: "course_content_not_found" } });
    await post({ week: 1, screen: 5, stars: 3, xp: 50 });
    expect(m.recordLearningDay).not.toHaveBeenCalled();
  });

  it("a week with no content row answers 404 so the lesson stops retrying it", async () => {
    m.upsertProgress.mockResolvedValue({ ok: false, error: { kind: "course_content_not_found" } });
    expect((await post({ week: 1, screen: 1 })).status).toBe(404);
  });

  it("DELETE wipes that one week for the account's own child", async () => {
    const res = await DELETE(new Request(`${URL_BASE}?week=5`, { method: "DELETE" }));
    expect(res.status).toBe(200);
    expect(m.resetWeekProgress).toHaveBeenCalledWith({ userId: "family-1", childProfileId: "child-1", productSlug: "cyber-heroes", week: 5 });
    expect((await DELETE(new Request(`${URL_BASE}?week=0`, { method: "DELETE" }))).status).toBe(400);
  });

  it("tells the merge when the week's saved place is older than the week's content", async () => {
    await post({ week: 6, screen: 0, stars: 0, xp: 0, completed: false });
    const { placeOutdated } = m.upsertProgress.mock.calls[0][0] as { placeOutdated: (d: Date) => boolean };
    const changedAt = new Date(heroesStamps["6"].changedAt).getTime();
    expect(placeOutdated(new Date(changedAt - 1000))).toBe(true);
    expect(placeOutdated(new Date(changedAt + 1000))).toBe(false);
  });
});
