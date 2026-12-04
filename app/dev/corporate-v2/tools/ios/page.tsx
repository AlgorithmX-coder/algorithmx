import IosGallery from "./IosGallery";
import { IOS_STATES, type IosState } from "./states";

/* Dev-only (middleware 404s /dev in production): ChatGPT on the iPhone,
 * personal account (T4). ?state=empty|plus|camera|review|attached|reply&tier=consumer-free|consumer-paid */
export const dynamic = "force-dynamic";
export const metadata = { title: "ChatGPT iPhone · Corporate v2" };

export default async function ChatGPTIosPage({ searchParams }: { searchParams: Promise<{ state?: string; tier?: string }> }) {
  const q = await searchParams;
  const state = IOS_STATES.find((s) => s.id === q.state)?.id ?? ("empty" as IosState);
  const tier = q.tier === "consumer-paid" ? "consumer-paid" : "consumer-free";
  return <IosGallery initialState={state} initialTier={tier} />;
}
