import type { OrgRole } from "@prisma/client";

/**
 * Who is at a school: the people who have joined, then the invites still
 * waiting. No database, so each case is tested plainly.
 */

export interface OrgPerson {
  id: string;
  /** Their own name. Null until they have an account and have given one. */
  name: string | null;
  email: string | null;
  /** True for whoever holds the licence. */
  isHead: boolean;
  /** Null while the invite is still waiting. */
  joinedAt: Date | null;
  invitedAt: Date | null;
  lastSignInAt: Date | null;
  /** Only on an invite nobody has used. A used one is no use to anybody else. */
  inviteToken: string | null;
}

export interface MemberInput {
  id: string;
  role: OrgRole;
  createdAt: Date;
  user: { name: string | null; email: string | null; lastSignInAt: Date | null };
}

export interface InviteInput {
  id: string;
  role: OrgRole;
  email: string;
  invitedAt: Date;
  inviteToken: string;
}

const key = (email: string | null) => (email ?? "").trim().toLowerCase();

/** `headName` is the contact name staff typed when they set the school up:
 *  the licence holder's name until they join and give their own (owner,
 *  2026-12-04: "mention the name, and then the email"). Other invites carry
 *  no name until somebody joins. */
export function peopleRows(members: MemberInput[], invites: InviteInput[], headName?: string | null): OrgPerson[] {
  const joined: OrgPerson[] = members.map((m) => ({
    id: m.id,
    name: m.user.name?.trim() || null,
    email: m.user.email,
    isHead: m.role === "ADMIN",
    joinedAt: m.createdAt,
    invitedAt: null,
    lastSignInAt: m.user.lastSignInAt,
    inviteToken: null,
  }));

  /* Somebody can join by the staff link while their own invite sits unused.
     Listing both would say one person has joined and has not. The exception
     is the licence holder's invite: joining by the staff link makes them a
     teacher, so that invite is still the thing they need. */
  const waiting = invites.filter((i) => {
    const same = joined.filter((p) => key(p.email) !== "" && key(p.email) === key(i.email));
    if (same.length === 0) return true;
    return i.role === "ADMIN" && !same.some((p) => p.isHead);
  });

  const open: OrgPerson[] = waiting.map((i) => ({
    id: i.id,
    name: i.role === "ADMIN" ? headName?.trim() || null : null,
    email: i.email,
    isHead: i.role === "ADMIN",
    joinedAt: null,
    invitedAt: i.invitedAt,
    lastSignInAt: null,
    inviteToken: i.inviteToken,
  }));

  /* The licence holder first, and somebody who has joined before somebody
     who has not. Otherwise the order they came in. */
  return [...joined, ...open].sort((a, b) => Number(b.isHead) - Number(a.isHead));
}
