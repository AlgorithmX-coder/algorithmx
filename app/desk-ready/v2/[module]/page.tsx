import { notFound, redirect } from "next/navigation";
import { ALL_MODULES } from "../../syllabus";

/**
 * /desk-ready/v2/[module] - the old address of a rebuilt module, used while
 * it was being tested. Every module now lives at /desk-ready/mN, so an old
 * link goes there (that page has its own sign-in check). Anything that is
 * not one of the course's modules is not found.
 */
export default async function DeskReadyV2Page({ params }: { params: Promise<{ module: string }> }) {
  const { module } = await params;
  if (!ALL_MODULES.some((m) => m.id === module)) notFound();
  redirect(`/desk-ready/${module}`);
}
