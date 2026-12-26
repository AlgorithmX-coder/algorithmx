/* The connection the Prisma CLI uses (prisma migrate deploy in vercel-build,
 * prisma studio). The app itself connects through app/lib/prisma.ts, which
 * keeps using DATABASE_URL as it is.
 *
 * Why: migrate deploy holds a Postgres session advisory lock while it runs.
 * Through Neon's "-pooler" host (PgBouncer) that session can stay parked on
 * a pooled server connection after the build exits, so the lock is never
 * released and every following production build fails with P1002 until the
 * pooler drops the connection (about an hour). Neon's own guidance is to
 * run Prisma Migrate over the direct host. A direct connection closes when
 * the build process exits, which frees the lock at once.
 *
 * DIRECT_DATABASE_URL wins when set. Otherwise a Neon pooler URL is turned
 * into its direct twin by dropping "-pooler" from the host name. Any other
 * URL (localhost, CI) is returned unchanged. */
export function migrateUrl(env: Record<string, string | undefined>): string | undefined {
  if (env.DIRECT_DATABASE_URL) return env.DIRECT_DATABASE_URL;
  return env.DATABASE_URL ? directNeonUrl(env.DATABASE_URL) : undefined;
}

export function directNeonUrl(url: string): string {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return url;
  }
  if (!/\.neon\.tech$/i.test(u.hostname) || !/-pooler\./i.test(u.hostname)) return url;
  u.hostname = u.hostname.replace(/-pooler\./i, ".");
  u.searchParams.delete("pgbouncer");
  return u.toString();
}
