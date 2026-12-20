import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";

/* The library release: the migration only adds columns, so existing
 * enrolments read as edition 1. With the switch on, a NEW AI Fluent
 * enrolment is edition 2; one a learner already holds is never touched,
 * and no other course gets an edition. The developer preview never turns
 * on in a production build. */

const db = vi.hoisted(() => ({
  product: { findMany: vi.fn(), findUnique: vi.fn() },
  enrolment: { findMany: vi.fn(), createMany: vi.fn() },
  entitlement: { upsert: vi.fn() },
}));
vi.mock("@/app/lib/prisma", () => ({ prisma: db }));

import { enrolOnEveryTrack } from "@/app/lib/aiCleared";
import { libraryPreview, newEnrolmentEdition } from "@/app/lib/fluentLibrary";
import { FLUENT_LIBRARY_FOR_NEW_ENROLMENTS } from "./switch";
import { editionOf } from "./editions";

const MIGRATION = join(process.cwd(), "prisma", "migrations", "20261215190000_fluent_library_edition", "migration.sql");

describe("the migration", () => {
  const sql = readFileSync(MIGRATION, "utf8");
  const statements = sql
    .split("\n")
    .filter((l) => !l.trim().startsWith("--"))
    .join("\n")
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);

  it("only adds columns to Enrolment: no drop, rename, type change, update or delete", () => {
    expect(statements).toHaveLength(1);
    expect(statements[0]).toMatch(/^ALTER TABLE "Enrolment" ADD COLUMN/);
    expect(sql).not.toMatch(/\b(DROP|RENAME|UPDATE|DELETE|TRUNCATE|ALTER COLUMN|TYPE)\b/i);
    const added = [...sql.matchAll(/ADD COLUMN\s+"(\w+)"/g)].map((m) => m[1]).sort();
    expect(added).toEqual(["edition", "picks", "toolPlan"]);
  });

  it("gives every existing enrolment edition 1 through a constant default, and leaves the rest empty", () => {
    /* A constant default is filled without rewriting the table (Postgres 11 and later). */
    expect(sql).toMatch(/"edition" INTEGER NOT NULL DEFAULT 1/);
    for (const c of ["toolPlan"]) expect(sql).not.toMatch(new RegExp(`"${c}"[^,;]*NOT NULL`));
    expect(sql).toMatch(/"picks" INTEGER\[\] DEFAULT ARRAY\[\]::INTEGER\[\]/);
    expect(editionOf(1)).toBe(1);
    expect(editionOf(null)).toBe(1);
  });
});

describe("with the switch on", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it("is on: a new AI Fluent enrolment is edition 2, every other course 1", () => {
    expect(FLUENT_LIBRARY_FOR_NEW_ENROLMENTS).toBe(true);
    expect(newEnrolmentEdition("ai-fluent")).toBe(2);
    for (const slug of ["ai-cleared", "cyber-awareness"]) expect(newEnrolmentEdition(slug)).toBe(1);
  });

  it("makes a new AI Fluent enrolment edition 2, and AI Cleared without an edition", async () => {
    db.product.findMany.mockResolvedValue([
      { id: "p-fluent", slug: "ai-fluent" },
      { id: "p-cleared", slug: "ai-cleared" },
    ]);
    db.enrolment.findMany.mockResolvedValue([]);
    db.product.findUnique.mockImplementation(async ({ where }: { where: { slug: string } }) => ({ id: `p-${where.slug}` }));
    db.entitlement.upsert.mockResolvedValue({});
    await enrolOnEveryTrack({ userId: "u1", orgId: "o1", track: "finance" });
    const rows = db.enrolment.createMany.mock.calls[0][0].data as Record<string, unknown>[];
    expect(rows).toHaveLength(2);
    expect(rows.find((r) => r.productId === "p-fluent")).toMatchObject({ edition: 2 });
    expect(rows.find((r) => r.productId === "p-cleared")).not.toHaveProperty("edition");
  });

  it("leaves an AI Fluent enrolment the learner already holds alone: no new row, no edition change", async () => {
    db.product.findMany.mockResolvedValue([
      { id: "p-fluent", slug: "ai-fluent" },
      { id: "p-cleared", slug: "ai-cleared" },
    ]);
    db.enrolment.findMany.mockResolvedValue([{ productId: "p-fluent" }]);
    db.product.findUnique.mockImplementation(async ({ where }: { where: { slug: string } }) => ({ id: `p-${where.slug}` }));
    db.entitlement.upsert.mockResolvedValue({});
    await enrolOnEveryTrack({ userId: "u1", orgId: "o1", track: "finance" });
    const rows = db.enrolment.createMany.mock.calls[0][0].data as Record<string, unknown>[];
    expect(rows.map((r) => r.productId)).toEqual(["p-cleared"]);
    expect(Object.keys(db.enrolment)).not.toContain("update");
  });

  it("never turns the developer preview on in a production build, whatever the environment says", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("FLUENT_LIBRARY_PREVIEW", "1");
    expect(libraryPreview()).toBe(false);
  });
});
