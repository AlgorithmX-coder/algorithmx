import ExcelGallery from "./ExcelGallery";
import { STATES, type StateId } from "./states";

/* Dev-only (middleware 404s /dev in production). The Excel surface for AI
 * Fluent (X1): Excel for Windows with and without the Copilot pane, every
 * state switchable inside the approved Windows desktop. ?state=<id> opens
 * one directly. */
export const dynamic = "force-dynamic";
export const metadata = { title: "Excel and Copilot surface · Corporate v2" };

export default async function DevExcelSurface({ searchParams }: { searchParams: Promise<{ state?: string }> }) {
  const q = await searchParams;
  const state: StateId = STATES.find((s) => s.id === q.state)?.id ?? STATES[0].id;
  return <ExcelGallery initial={state} />;
}
