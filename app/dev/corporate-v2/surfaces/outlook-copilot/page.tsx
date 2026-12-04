import CopilotGallery from "./CopilotGallery";
import { STATES, type StateId } from "./states";

/* Dev-only (middleware 404s /dev in production). Copilot in Outlook (O2):
 * Draft with Copilot in a reply and a new mail, Summary by Copilot, and the
 * Copilot pane, every state switchable inside the approved Windows desktop.
 * ?state=<id> opens one directly. */
export const dynamic = "force-dynamic";
export const metadata = { title: "Copilot in Outlook · Corporate v2" };

export default async function DevOutlookCopilot({ searchParams }: { searchParams: Promise<{ state?: string }> }) {
  const q = await searchParams;
  const state: StateId = STATES.find((s) => s.id === q.state)?.id ?? STATES[0].id;
  return <CopilotGallery initial={state} />;
}
