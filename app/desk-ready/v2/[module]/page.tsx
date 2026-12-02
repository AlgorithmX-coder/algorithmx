import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireCourse } from "@/app/lib/courseAccess";
import { isV2 } from "../shell/catalogue";
import ModuleV2 from "./ModuleV2";

/**
 * /desk-ready/v2/[module] - Desk Ready v2 (docs/desk-ready/v2-module-spec.md).
 * The modules moved to v2 so far are listed in shell/catalogue.ts. v1
 * (/desk-ready/m0 ...) stays live and nothing links here from v1 yet. Same
 * access rule as every course page; noindex.
 */

export const metadata: Metadata = {
  title: "Desk Ready (pilot)",
  robots: { index: false, follow: false },
};

export default async function DeskReadyV2Page({ params }: { params: Promise<{ module: string }> }) {
  const { module } = await params;
  if (!isV2(module)) notFound();
  await requireCourse("desk-ready", `/desk-ready/v2/${module}`);
  return <ModuleV2 id={module} />;
}
