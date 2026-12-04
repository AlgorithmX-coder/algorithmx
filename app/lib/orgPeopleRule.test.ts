import { describe, expect, it } from "vitest";
import { peopleRows, type InviteInput, type MemberInput } from "./orgPeopleRule";

const member = (o: { id?: string; role?: MemberInput["role"]; email?: string | null; name?: string | null } = {}): MemberInput => ({
  id: o.id ?? "m1",
  role: o.role ?? "MANAGER",
  createdAt: new Date("2026-11-30"),
  user: { name: o.name ?? null, email: o.email === undefined ? "t@oak.example" : o.email, lastSignInAt: null },
});
const invite = (o: Partial<InviteInput> = {}): InviteInput => ({
  id: "i1",
  role: "MANAGER",
  email: "t@oak.example",
  invitedAt: new Date("2026-11-29"),
  inviteToken: "tok",
  ...o,
});

describe("peopleRows", () => {
  it("a school nobody has joined yet shows who was invited, with the link", () => {
    const [p, ...rest] = peopleRows([], [invite({ role: "ADMIN", email: "head@oak.example" })]);
    expect(rest).toEqual([]);
    expect(p).toMatchObject({ email: "head@oak.example", isHead: true, joinedAt: null, inviteToken: "tok" });
  });

  it("names the licence holder from the contact staff typed until they join", () => {
    const rows = peopleRows([], [invite({ role: "ADMIN", id: "h" }), invite({ id: "t", email: "x@oak.example" })], " Alex Paul ");
    expect(rows.map((r) => r.name)).toEqual(["Alex Paul", null]);
  });

  it("somebody who has joined carries no invite link", () => {
    const [p] = peopleRows([member({ role: "ADMIN", name: " Helen Marsh " })], []);
    expect(p).toMatchObject({ name: "Helen Marsh", isHead: true, inviteToken: null });
    expect(p.joinedAt).not.toBeNull();
  });

  it("does not list a person twice when they joined by the staff link, whatever the case", () => {
    expect(peopleRows([member({ email: "T@Oak.example" })], [invite()])).toHaveLength(1);
  });

  it("keeps the licence holder's invite if they only joined as a teacher", () => {
    const rows = peopleRows([member()], [invite({ role: "ADMIN" })]);
    expect(rows.map((r) => r.inviteToken)).toEqual(["tok", null]);
  });

  it("an account with no address is not mistaken for an invite", () => {
    expect(peopleRows([member({ email: null })], [invite()])).toHaveLength(2);
  });

  it("puts the licence holder first, then joined before invited", () => {
    const rows = peopleRows(
      [member({ id: "t", email: "a@oak.example" }), member({ id: "h", role: "ADMIN", email: "h@oak.example" })],
      [invite({ id: "w", email: "w@oak.example" })],
    );
    expect(rows.map((r) => r.id)).toEqual(["h", "t", "w"]);
  });
});
