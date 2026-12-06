import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/app/lib/prisma";
import DeskReadyLanding, { type DeskHeroVisual } from "../DeskReadyLanding";

/**
 * /desk-ready/hero-lab - a developer page for choosing the landing hero's
 * right-hand side. It renders the real Desk Ready landing with a chosen hero:
 *   ?v=a   the practice computer with Outlook, Excel and Copilot open at once
 *   ?v=b   the practice computer, one app at a time, with tabs
 *   ?v=card (or nothing) the current live card
 * It exists only on a developer's machine (next dev): in any built
 * deployment it is a 404. Noindex; not linked from anywhere.
 */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Hero lab | Desk Ready",
  robots: { index: false, follow: false },
};

const PICK: Record<string, DeskHeroVisual> = { a: "all", b: "tour", card: "card" };

export default async function DeskReadyHeroLab({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  if (process.env.NODE_ENV !== "development") notFound();
  const { v } = await searchParams;
  const hero = PICK[typeof v === "string" ? v : ""] ?? "card";
  const product = await prisma.product.findUnique({ where: { slug: "desk-ready" } });
  if (!product) notFound();
  return <DeskReadyLanding priceGBP={product.priceGBP} hero={hero} />;
}
