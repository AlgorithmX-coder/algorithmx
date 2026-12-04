import WordGallery from "./WordGallery";
import { STATES, type StateId } from "./states";

/* Dev-only (middleware 404s /dev in production). Word for Windows with the
 * Copilot pane (W1), every state switchable: ?s=<state id>. */
export const metadata = { title: "Word with Copilot · Corporate v2" };

export default async function DevSurfacesWord({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const q = await searchParams;
  const initial: StateId = STATES.find((x) => x.id === q.s)?.id ?? "pane-summary";
  return <WordGallery initial={initial} />;
}
