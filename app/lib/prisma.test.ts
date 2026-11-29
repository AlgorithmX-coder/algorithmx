import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/* The live site built a new client on every property access, so no
 * interactive transaction could work there (adding a pupil, 2026-11-27).
 * Development kept the client, which is why nothing caught it: this runs
 * with NODE_ENV set to production on purpose. */
const h = vi.hoisted(() => ({ made: 0 }));

vi.mock("@prisma/adapter-pg", () => ({ PrismaPg: class {} }));
vi.mock("@prisma/client", () => ({
  PrismaClient: class {
    id = ++h.made;
    user = { owner: this.id };
    class = { owner: this.id };
    $transaction() {
      return this;
    }
  },
}));

type Fake = { user: { owner: number }; class: { owner: number }; $transaction(): { id: number } };

async function load(): Promise<Fake> {
  vi.resetModules();
  return (await import("./prisma")).prisma as unknown as Fake;
}

describe.each(["production", "development"])("prisma in %s", (env) => {
  beforeEach(() => {
    h.made = 0;
    delete (globalThis as { prisma?: unknown }).prisma;
    vi.stubEnv("NODE_ENV", env);
    vi.stubEnv("DATABASE_URL", "postgresql://x:x@localhost:5432/none");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    delete (globalThis as { prisma?: unknown }).prisma;
  });

  it("builds one client however many times it is used", async () => {
    const prisma = await load();
    const owners = [prisma.user.owner, prisma.class.owner, prisma.user.owner, prisma.$transaction().id];
    expect(new Set(owners).size).toBe(1);
    expect(h.made).toBe(1);
  });

  it("runs $transaction on the client, not on the proxy", async () => {
    const prisma = await load();
    const self = prisma.$transaction();
    expect(self).not.toBe(prisma);
    expect(self.id).toBe(prisma.user.owner);
  });
});
