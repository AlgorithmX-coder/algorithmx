import type { Metadata } from "next";
import { notFound } from "next/navigation";
import SimHarness from "./SimHarness";

/**
 * /desk-ready/v2/sim - developer harness for the Windows 11 simulator used by
 * Desk Ready v2. Shows the full simulator, its event log, and buttons for
 * "Show me where" and "Do it for me". It is a tool for building, not a page
 * for learners, so it exists only on a developer's machine (next dev): in
 * any built deployment it is a 404. Noindex; not linked from anywhere.
 */
export const metadata: Metadata = {
  title: "Windows 11 simulator | Desk Ready",
  robots: { index: false, follow: false },
};

export default function DeskReadySimPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <SimHarness />;
}
