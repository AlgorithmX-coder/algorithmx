import PasteTest from "@/app/corporate-v2/cleared-m2/PasteTest";

/* Dev-only: AI Cleared Module 2 "The paste test" on the v2 workstation.
 * The tool comes from the picker (localStorage cv2:tool) or ?tool=.
 * Middleware 404s /dev in production. */
export const dynamic = "force-dynamic";

export default async function PastePage({ searchParams }: { searchParams: Promise<{ tool?: string }> }) {
  const { tool } = await searchParams;
  const picked = (["copilot", "chatgpt", "claude", "gemini"] as const).find((t) => t === tool);
  return <PasteTest key={picked ?? "stored"} initialTool={picked} />;
}
