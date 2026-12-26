import { describe, expect, it } from "vitest";
import { directNeonUrl, migrateUrl } from "./migrateUrl";

const POOLED = "postgresql://app_user:p%40ss%2Fword@ep-quiet-dawn-ab12cd34-pooler.eu-west-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require";

describe("migrate connection", () => {
  it("drops -pooler from a Neon host and keeps everything else", () => {
    expect(directNeonUrl(POOLED)).toBe(
      "postgresql://app_user:p%40ss%2Fword@ep-quiet-dawn-ab12cd34.eu-west-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require",
    );
  });

  it("removes a pgbouncer flag that only makes sense on the pooler", () => {
    expect(directNeonUrl("postgresql://u:p@ep-x-pooler.eu-west-2.aws.neon.tech/db?pgbouncer=true&sslmode=require")).toBe(
      "postgresql://u:p@ep-x.eu-west-2.aws.neon.tech/db?sslmode=require",
    );
  });

  it("leaves a direct Neon URL, localhost and junk alone", () => {
    const direct = "postgresql://u:p@ep-x.eu-west-2.aws.neon.tech/db?sslmode=require";
    expect(directNeonUrl(direct)).toBe(direct);
    expect(directNeonUrl("postgresql://postgres:postgres@localhost:5432/algorithmx_test")).toBe("postgresql://postgres:postgres@localhost:5432/algorithmx_test");
    expect(directNeonUrl("not a url")).toBe("not a url");
  });

  it("only rewrites Neon hosts", () => {
    const other = "postgresql://u:p@db-pooler.example.com/db";
    expect(directNeonUrl(other)).toBe(other);
  });

  it("prefers DIRECT_DATABASE_URL, falls back to DATABASE_URL, else nothing", () => {
    expect(migrateUrl({ DIRECT_DATABASE_URL: "postgresql://a@h/d", DATABASE_URL: POOLED })).toBe("postgresql://a@h/d");
    expect(migrateUrl({ DATABASE_URL: POOLED })).not.toContain("-pooler");
    expect(migrateUrl({})).toBeUndefined();
  });
});
