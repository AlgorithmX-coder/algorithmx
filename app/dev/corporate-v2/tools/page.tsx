import Gallery, { type GalleryState } from "@/app/corporate-v2/tools/Gallery";
import type { ToolId } from "@/app/corporate-v2/shell/Workstation";
import type { ToolTier } from "@/app/corporate-v2/tools/types";

/* Dev-only: one AI tool, full size, for visual review. Middleware 404s
 * /dev in production. ?tool=chatgpt&tier=enterprise&state=empty|reply */
export const dynamic = "force-dynamic";

export default async function ToolsGalleryPage({ searchParams }: { searchParams: Promise<{ tool?: string; tier?: string; state?: string; theme?: string }> }) {
  const q = await searchParams;
  const tool = (["copilot", "chatgpt", "claude", "gemini"] as const).find((t) => t === q.tool) ?? ("chatgpt" as ToolId);
  const tier = (["enterprise", "consumer-paid", "consumer-free"] as const).find((t) => t === q.tier) ?? ("enterprise" as ToolTier);
  const state: GalleryState = q.state === "reply" ? "reply" : "empty";
  const theme = q.theme === "dark" ? "dark" : "light";
  return <Gallery initialTool={tool} initialTier={tier} initialState={state} initialTheme={theme} />;
}
