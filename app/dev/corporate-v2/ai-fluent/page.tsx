import Player from "@/app/corporate-v2/player/Player";
import { defaultToolFor } from "@/app/corporate-v2/player/toolChoice";
import { DEFAULT_FIRM, TRACKS, type Phase } from "@/app/ai-cleared/engine/types";
import { FLUENT_MODULE_LIST, getFluentModule } from "@/app/ai-fluent/manifests";
import { keyCardSets } from "@/app/corporate-v2/player/keycard/keyCards";

/* Dev-only preview of an AI Fluent module on the v2 player, with no
 * database and no model: replies are scripted, nothing persists. Mirrors
 * /dev/ai-fluent. Middleware 404s /dev in production.
 * ?m=1..9 picks the module, ?track= the desk, ?phase=practise|prove starts
 * there, ?done=all marks every other module done, ?tool= sets the firm's
 * tool (a pick stored by the tool picker in localStorage cv2:tool still wins
 * after mount), ?office=word|excel|outlook|teams puts the module's loop
 * practice inside that Office app. The Key card lists the earlier modules
 * only with ?done=all. */
export const dynamic = "force-dynamic";
export const metadata = { title: "AI Fluent · Corporate v2" };

const PHASES: Phase[] = ["learn", "practise", "prove"];
const TOOLS = ["copilot", "chatgpt", "gemini", "claude"] as const;
const OFFICE = ["word", "excel", "outlook", "teams"] as const;

export default async function DevCorporateV2AiFluent({
  searchParams,
}: {
  searchParams: Promise<{ m?: string; track?: string; done?: string; phase?: string; tool?: string; office?: string }>;
}) {
  const { m, track: trackParam, done, phase, tool: toolParam, office } = await searchParams;
  const base = getFluentModule(Number(m ?? 1)) ?? getFluentModule(1)!;
  const app = OFFICE.find((a) => a === office);
  const manifest = app
    ? {
        ...base,
        tracks: Object.fromEntries(
          Object.entries(base.tracks).map(([k, block]) => {
            if (!block) return [k, block];
            const withOffice = (pr: NonNullable<typeof block.practise>) => (pr.kind === "loop" ? { ...pr, office: app } : pr);
            return [k, { ...block, practise: block.practise ? withOffice(block.practise) : undefined, practises: block.practises?.map(withOffice) }];
          }),
        ),
      }
    : base;
  const track = TRACKS.find((t) => t === trackParam) ?? "finance";
  const firm = {
    ...DEFAULT_FIRM,
    name: "Marlow Fenwick LLP",
    contactName: "Priya Nair",
    contactRole: "Data Protection Officer",
    /* A tool name only: the manifests add "with your work account". */
    approvedTools: ["Microsoft 365 Copilot"],
    askFirstTools: ["Claude Team", "Gemini in Google Workspace"],
    bannedTools: ["Personal ChatGPT", "Browser extensions that read the page", "Meeting note-takers"],
  };
  const tool = TOOLS.find((t) => t === toolParam);
  return (
    <Player
      key={`${base.n}:${track}:${phase ?? ""}:${tool ?? ""}:${app ?? ""}`}
      manifest={manifest}
      track={track}
      firm={firm}
      firmTool={tool ?? defaultToolFor(firm)}
      learnerName="Hannah"
      courseMap={FLUENT_MODULE_LIST.map((x) => ({ ...x, done: done === "all" && x.n !== base.n }))}
      initialPhase={PHASES.find((p) => p === phase)}
      live={false}
      keyCards={keyCardSets(base, FLUENT_MODULE_LIST, getFluentModule, done === "all" ? FLUENT_MODULE_LIST.map((x) => x.n) : [])}
    />
  );
}
