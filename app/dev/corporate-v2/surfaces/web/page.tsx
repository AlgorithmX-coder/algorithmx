import WebSurfacesGallery from "./WebSurfacesGallery";
import { ALL_STATES, type SurfaceState } from "./states";

/* Dev-only: the browser surfaces B1 to B4 for visual review, every state
 * switchable. ?s=<state>. Middleware 404s /dev in production. */
export const dynamic = "force-dynamic";

export default async function WebSurfacesPage({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  const { s } = await searchParams;
  const initial = (ALL_STATES as string[]).includes(s ?? "") ? (s as SurfaceState) : "signin-fake";
  return <WebSurfacesGallery key={initial} initial={initial} />;
}
