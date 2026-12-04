import Player from "@/app/corporate-v2/player/Player";
import { defaultToolFor } from "@/app/corporate-v2/player/toolChoice";
import { DEFAULT_FIRM, TRACKS, type Phase } from "@/app/ai-cleared/engine/types";
import { AWARENESS_MODULE_LIST, getAwarenessModule } from "@/app/cyber-awareness/manifests";

/* Dev-only preview of a Cyber Awareness module on the v2 player, with no
 * database: nothing persists, every reply is scripted. Mirrors
 * /dev/cyber-awareness. Middleware 404s /dev in production.
 * ?m=1..8 picks the module, ?track= the desk (every desk plays the same
 * block), ?done=all marks every other module done so the last module's
 * result shows the course finished, ?phase=practise|prove starts there as
 * a resumed learner would. The tool is the picker's (cv2:tool), else the
 * firm's, else Copilot. */
export const dynamic = "force-dynamic";
export const metadata = { title: "Cyber Awareness · Corporate v2" };

const PHASES: Phase[] = ["learn", "practise", "prove"];

export default async function DevCorporateV2CyberAwareness({ searchParams }: { searchParams: Promise<{ m?: string; track?: string; done?: string; phase?: string }> }) {
  const { m, track: trackParam, done, phase } = await searchParams;
  const manifest = getAwarenessModule(Number(m ?? 1)) ?? getAwarenessModule(1)!;
  const track = TRACKS.find((t) => t === trackParam) ?? "general";
  const firm = {
    ...DEFAULT_FIRM,
    name: "Marlow Fenwick LLP",
    contactName: "Priya Nair",
    contactRole: "Head of IT and Security",
  };
  return (
    <Player
      key={`${manifest.n}:${track}:${phase ?? ""}`}
      manifest={manifest}
      track={track}
      firm={firm}
      firmTool={defaultToolFor(firm)}
      learnerName="Hannah"
      courseMap={AWARENESS_MODULE_LIST.map((x) => ({ ...x, done: done === "all" && x.n !== manifest.n }))}
      initialPhase={PHASES.find((p) => p === phase)}
      live={false}
    />
  );
}
