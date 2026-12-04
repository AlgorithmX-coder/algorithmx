import RecapGallery from "./RecapGallery";
import { STATES, type StateId } from "./states";

/* Dev-only (middleware 404s /dev in production). The Teams meeting recap
 * (M1): AI summary with Meeting notes and Follow-up tasks, Transcript,
 * Mentions and Copilot in the meeting, every state switchable inside the
 * approved Windows desktop. ?state=<id> opens one directly. */
export const dynamic = "force-dynamic";
export const metadata = { title: "Teams meeting recap · Corporate v2" };

export default async function DevTeamsRecap({ searchParams }: { searchParams: Promise<{ state?: string }> }) {
  const q = await searchParams;
  const state: StateId = STATES.find((s) => s.id === q.state)?.id ?? STATES[0].id;
  return <RecapGallery initial={state} />;
}
