import type { Metadata } from "next";
import WeekPlayer from "../learn/WeekPlayer";
import module22 from "../lessons/module22";
import { requireCourse } from "@/app/lib/courseAccess";

/**
 * /pro/module22 - Module 22: Linux, the defender's command line (5 topics).
 *
 * The last module of Act 4 on the course hub, numbered 22 so existing saved
 * progress keeps its module numbers. Every topic's Try is the practice Linux
 * terminal. Gated exactly like Module 2. Noindex until launch.
 */
export const metadata: Metadata = {
  title: "Module 22: Linux, the defender's command line | Cyber Pro",
  robots: { index: false, follow: false },
};

export default async function ProModule22Page() {
  await requireCourse("cyberstart-pro", "/pro/module22");
  return <WeekPlayer week={module22} />;
}
