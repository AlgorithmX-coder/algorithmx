import "dotenv/config";
import { defineConfig } from "prisma/config";
import { migrateUrl } from "./app/lib/migrateUrl";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    /* Neon's direct host, not the pooler: see app/lib/migrateUrl.ts (P1002 stale lock). */
    url: migrateUrl(process.env) || "postgresql://dummy:dummy@localhost:5432/dummy",
  },
});