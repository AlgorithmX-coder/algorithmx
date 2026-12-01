import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireCourse } from "@/app/lib/courseAccess";
import ModuleV2 from "./ModuleV2";

/**
 * /desk-ready/v2/[module] - the Desk Ready v2 pilot (docs/desk-ready/v2-module-spec.md).
 * Only m0 exists in the pilot. v1 (/desk-ready/m0 ...) stays live and nothing
 * links here yet. Same access rule as every course page; noindex.
 */

const READY = ["m0"] as const;
type ReadyId = (typeof READY)[number];

export const metadata: Metadata = {
  title: "Desk Ready (pilot)",
  robots: { index: false, follow: false },
};

export default async function DeskReadyV2Page({ params }: { params: Promise<{ module: string }> }) {
  const { module } = await params;
  if (!READY.includes(module as ReadyId)) notFound();
  await requireCourse("desk-ready", `/desk-ready/v2/${module}`);
  return <ModuleV2 id={module as ReadyId} />;
}
