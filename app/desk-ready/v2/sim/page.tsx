import type { Metadata } from "next";
import SimHarness from "./SimHarness";

/**
 * /desk-ready/v2/sim - developer harness for the Windows 11 simulator used by
 * Desk Ready v2. Shows the full simulator, its event log, and buttons for
 * "Show me where" and "Do it for me". Noindex; not linked from anywhere.
 */
export const metadata: Metadata = {
  title: "Windows 11 simulator | Desk Ready",
  robots: { index: false, follow: false },
};

export default function DeskReadySimPage() {
  return <SimHarness />;
}
