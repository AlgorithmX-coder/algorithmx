import type { Metadata } from "next";
import ModuleFive from "./ModuleFive";
import { requireCourse } from "@/app/lib/courseAccess";
import { deskModule } from "../modulePage";

/**
 * /desk-ready/m5 - Module 5: Putting business data in (5 lessons), the
 * second pilot module. Open during UAT like the rest of the course;
 * noindex until launch.
 */
export const metadata: Metadata = {
  title: "Module 5: Putting business data in | Desk Ready",
  robots: { index: false, follow: false },
};

export default async function DeskModuleFivePage() {
  await requireCourse("desk-ready", "/desk-ready/m5");
  return deskModule("m5", <ModuleFive />);
}
