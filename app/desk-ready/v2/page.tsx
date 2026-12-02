import type { Metadata } from "next";
import { requireCourse } from "@/app/lib/courseAccess";
import V2Home from "./V2Home";

/**
 * /desk-ready/v2 - the Desk Ready v2 home: the modules moved to v2 so far,
 * how far the learner has got in each, "carry on", and the full reset of
 * the shared practice computer. Every module's "Back to all modules" comes
 * here. Same access rule as the module pages; noindex.
 */

export const metadata: Metadata = {
  title: "Desk Ready (pilot)",
  robots: { index: false, follow: false },
};

export default async function DeskReadyV2Home() {
  await requireCourse("desk-ready", "/desk-ready/v2");
  return <V2Home />;
}
