import SurfacesGallery from "./SurfacesGallery";
import { STATES, type StateId } from "./states";

/* Dev-only (middleware 404s /dev in production). The Teams call window and
 * the Windows 11 extras, every state switchable: ?s=<state id>. */
export const metadata = { title: "Teams calls and Windows extras · Corporate v2" };

export default async function DevSurfacesWindows({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const q = await searchParams;
  const initial: StateId = STATES.find((x) => x.id === q.s)?.id ?? "call-video";
  return <SurfacesGallery initial={initial} />;
}
