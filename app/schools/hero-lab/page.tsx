import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JetBrains_Mono } from "next/font/google";
import SchoolsHolo, { type SchoolsHeroVisual } from "@/app/components/schools-holo/SchoolsHolo";

/**
 * /schools/hero-lab - a developer page for choosing the /schools hero's
 * backdrop. It renders the real /schools page with a chosen hero:
 *   ?v=e      the live page: the classroom film behind the words, the globe a fifth smaller
 *   ?v=globe  (or nothing) the earlier hero, the globe alone, for comparison
 * It exists only on a developer's machine (next dev): in any built
 * deployment it is a 404. Noindex; not linked from anywhere.
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Hero lab | AlgorithmX for Schools",
  robots: { index: false, follow: false },
};

/* the label face /schools loads in its page (app/schools/page.tsx) */
const jetbrains = JetBrains_Mono({ variable: "--font-jetbrains", weight: ["400", "500", "600", "700"], subsets: ["latin"], display: "swap" });

const PICK: Record<string, SchoolsHeroVisual> = { e: "e", globe: "globe" };

export default async function SchoolsHeroLab({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  if (process.env.NODE_ENV !== "development") notFound();
  const { v } = await searchParams;
  const hero = PICK[typeof v === "string" ? v : ""] ?? "globe";
  return (
    <div className={jetbrains.variable} style={{ display: "contents" }}>
      <SchoolsHolo hero={hero} />
    </div>
  );
}
