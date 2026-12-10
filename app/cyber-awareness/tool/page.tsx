import type { Metadata } from "next";
import { liveToolPage } from "@/app/corporate-v2/live/toolPage";

/* /cyber-awareness/tool: which AI tool your company uses. Reached from Change on the
 * tool chip in a module, and returns there. */
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your AI tool · Cyber Awareness | AlgorithmX" };

export default async function ToolPage() {
  return liveToolPage("cyber-awareness");
}
