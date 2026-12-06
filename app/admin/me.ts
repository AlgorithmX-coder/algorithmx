import { prisma } from "@/app/lib/prisma";

/* The signed-in staff member's display name, read fresh from the database.
 * Sessions are JWTs, so session.user.name is whatever it was at sign-in;
 * after a rename from the sidebar only the database has the new one.
 * Callers must already have checked the user is staff. */
export async function myName(userId: string): Promise<string | null> {
  const me = await prisma.user.findUnique({ where: { id: userId }, select: { name: true } });
  return me?.name ?? null;
}
