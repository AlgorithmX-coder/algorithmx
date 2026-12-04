import { liveModulePage } from "@/app/corporate-v2/live/modulePage";
import { FLUENT_MODULE_LIST, getFluentModule } from "../../manifests";

/* /ai-fluent/m/[n]: AI Fluent module n on the v2 player (the real software on the
 * left, the coach on the right). The gate, firm, track and resume point are
 * in app/corporate-v2/live/modulePage.tsx. A module with no manifest 404s. */
export const dynamic = "force-dynamic";

export default async function ModulePage({ params }: { params: Promise<{ n: string }> }) {
  const { n } = await params;
  return liveModulePage({ course: "ai-fluent", raw: n, getModule: getFluentModule, list: FLUENT_MODULE_LIST });
}
