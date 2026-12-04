import PhoneGallery from "./PhoneGallery";
import { STATES, type GalleryStateId } from "./states";

/* Dev-only (middleware 404s /dev in production): every state of the iPhone
 * surfaces P1 and P2. ?state=lock-bombing&size=beside|centre */
export const dynamic = "force-dynamic";
export const metadata = { title: "iPhone surfaces · Corporate v2" };

export default async function PhoneSurfacesPage({ searchParams }: { searchParams: Promise<{ state?: string; size?: string }> }) {
  const q = await searchParams;
  const ids = STATES.flatMap((g) => g.items.map((i) => i.id));
  const state = (ids.find((id) => id === q.state) ?? "lock-asleep") as GalleryStateId;
  const size = q.size === "centre" ? "centre" : "beside";
  return <PhoneGallery initialState={state} initialSize={size} />;
}
