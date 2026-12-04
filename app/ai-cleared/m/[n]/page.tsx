import { liveModulePage } from "@/app/corporate-v2/live/modulePage";
import { MODULE_LIST, getModule } from "../../manifests";

/* /ai-cleared/m/[n]: AI Cleared module n on the v2 player (the real software on the
 * left, the coach on the right). The gate, firm, track and resume point are
 * in app/corporate-v2/live/modulePage.tsx. A module with no manifest 404s. */
export const dynamic = "force-dynamic";

export default async function ModulePage({ params }: { params: Promise<{ n: string }> }) {
  const { n } = await params;
  return liveModulePage({ course: "ai-cleared", raw: n, getModule: getModule, list: MODULE_LIST });
}
