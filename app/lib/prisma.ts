import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient | undefined };

/**
 * One client per server process, in EVERY environment.
 *
 * It used to be kept only outside production, the usual snippet for
 * surviving hot reload. That snippet assumes the client is also held in a
 * module constant. Here it is not: the export below is a proxy that asks for
 * the client on every property access, so in production each access built a
 * new PrismaClient with its own connection pool. Two things followed:
 *
 *  - every interactive transaction failed. `prisma.$transaction(fn)` ran with
 *    the proxy as `this`, so it began on one client and its writes went to
 *    others: P2028 "Transaction not found". Adding a pupil, moving one and
 *    deleting a school could not work on the live site, while all of them
 *    worked in development, where the client was kept.
 *  - every query opened a fresh connection.
 */
function getPrisma(): PrismaClient {
  if (globalForPrisma.prisma) return globalForPrisma.prisma;

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set");
  }

  globalForPrisma.prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });
  return globalForPrisma.prisma;
}

/* Lazy, so importing this file never needs DATABASE_URL (the build does not
   have one for every page). Methods are bound to the client itself, so
   nothing inside Prisma ever runs with the proxy as `this`. */
export const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = getPrisma();
    const value = Reflect.get(client, prop, client) as unknown;
    return typeof value === "function" ? value.bind(client) : value;
  },
});
