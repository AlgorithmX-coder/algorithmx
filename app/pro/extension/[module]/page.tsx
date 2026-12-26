import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ExtensionPlayer from "../../learn/ExtensionPlayer";
import { extensionFor } from "../../extensions";
import { requireCourse } from "@/app/lib/courseAccess";
import { readExtensionsDone } from "@/app/lib/proExtensions";

/* /pro/extension/<n> - the optional Extension after Module n (owner,
 * 2026-12-26): one per module, opened once the module is finished, never
 * counted towards readiness or the certificate. Every extension is one data
 * file in app/pro/extensions; a module with none is a 404 here.
 * Behind the site-password gate via middleware; noindex until launch. */

function moduleOf(raw: string): number | null {
  if (!/^\d{1,2}$/.test(raw)) return null;
  const n = Number(raw);
  return extensionFor(n) ? n : null;
}

export async function generateMetadata({ params }: { params: Promise<{ module: string }> }): Promise<Metadata> {
  const { module } = await params;
  const n = moduleOf(module);
  const ext = n ? extensionFor(n) : null;
  return {
    title: ext ? `Module ${n} Extension: ${ext.title} | Cyber Pro` : "Cyber Pro",
    robots: { index: false, follow: false },
  };
}

export default async function ProExtensionPage({ params }: { params: Promise<{ module: string }> }) {
  const { module } = await params;
  const n = moduleOf(module);
  if (!n) notFound();
  const { userId } = await requireCourse("cyberstart-pro", `/pro/extension/${n}`);
  const done = await readExtensionsDone(userId);
  return <ExtensionPlayer moduleN={n} doneOnAccount={(done ?? []).includes(n)} />;
}
