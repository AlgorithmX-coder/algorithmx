import type { Metadata } from "next";
import ModuleOne from "./ModuleOne";
import { requireCourse } from "@/app/lib/courseAccess";
import { deskModule } from "../modulePage";

/**
 * /desk-ready/m1 - Module 1: The work inbox (5 lessons, then two office
 * jobs: Monday's inbox and Reply all). Open during UAT like the rest of
 * the course; noindex until launch.
 */
export const metadata: Metadata = {
  title: "Module 1: The work inbox | Desk Ready",
  robots: { index: false, follow: false },
};

export default async function DeskModuleOnePage() {
  await requireCourse("desk-ready", "/desk-ready/m1");
  return deskModule("m1", <ModuleOne />);
}
