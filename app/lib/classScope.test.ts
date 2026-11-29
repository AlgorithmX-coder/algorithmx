import { describe, expect, it } from "vitest";
import { classWhere, scopeFor } from "./classScope";

describe("class scope", () => {
  it("a head opens every class in the school", () =>
    expect(classWhere(scopeFor({ orgId: "o1", role: "ADMIN", userId: "u1" }))).toEqual({ orgId: "o1" }));
  it("a teacher opens only their own", () =>
    expect(classWhere(scopeFor({ orgId: "o1", role: "MANAGER", userId: "u1" }))).toEqual({ orgId: "o1", teacherId: "u1" }));
  it("anything that is not a head is narrowed, so a new role fails shut", () =>
    expect(classWhere(scopeFor({ orgId: "o1", role: "LEARNER", userId: "u1" }))).toEqual({ orgId: "o1", teacherId: "u1" }));
});
