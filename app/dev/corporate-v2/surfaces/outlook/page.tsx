import SurfacesGallery from "./SurfacesGallery";
import { STATES, type StateId } from "./states";

/* Dev-only (middleware 404s /dev in production). The Outlook and Excel
 * surfaces for Cyber Awareness (O1 compose, Sent Items, the full profile
 * card, D1 company directory, X1 Unhide), every state switchable inside
 * the approved Windows desktop. ?state=<id> opens one directly. */
export const dynamic = "force-dynamic";
export const metadata = { title: "Outlook and Excel surfaces · Corporate v2" };

export default async function DevOutlookSurfaces({ searchParams }: { searchParams: Promise<{ state?: string }> }) {
  const q = await searchParams;
  const state: StateId = STATES.find((s) => s.id === q.state)?.id ?? STATES[0].id;
  return <SurfacesGallery initial={state} />;
}
