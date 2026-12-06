import type { Metadata } from "next";
import { requireCourse } from "@/app/lib/courseAccess";
import ModuleV2 from "../v2/ModuleV2";

/**
 * /desk-ready/m7 - Module 7: What the numbers mean (5 lessons, then two office
 * jobs: answer the manager's question, and the number that can't be right). Open during UAT like the rest of
 * the course; noindex until launch.
 */
export const metadata: Metadata = {
  title: "Module 7: What the numbers mean | Desk Ready",
  robots: { index: false, follow: false },
};

export default async function DeskModuleSevenPage() {
  await requireCourse("desk-ready", "/desk-ready/m7");
  return <ModuleV2 id="m7" />;
}
