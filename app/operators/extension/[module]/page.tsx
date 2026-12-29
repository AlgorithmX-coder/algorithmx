import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireCourse } from "@/app/lib/courseAccess";
import { getPortfolio } from "@/app/lib/opsPortfolio.actions";
import { extensionsDoneFor } from "@/app/lib/opsExtensions";
import { CURRICULUM } from "@/app/operators/range/curriculum";
import { EXTENSION_MODULES, extensionFor } from "@/app/operators/range/extensions";
import { extensionOpen } from "@/app/operators/range/extensions/lock";
import ExtensionPlayClient from "@/app/operators/range/extensions/ExtensionPlayClient";
import "@/app/operators/range/extensions/extension.css";

export const metadata: Metadata = {
  title: "Cyber Ops · Extension",
  robots: { index: false, follow: false },
};

/**
 * /operators/extension/[module]: the optional Extension for one Cyber Ops
 * module, a harder job on the same topic.
 *
 * Gated like a module (requireCourse on the Cyber Ops entitlement), so every
 * account with Cyber Ops can open it. It opens once its module is cleared,
 * by the account's own records (the same findings the portfolio shows), so
 * nobody runs ahead of the course; before that this page says which module
 * opens it. Finishing it is kept under its own key (app/lib/opsExtensions.ts)
 * and never counts towards rank, reputation or the certificate. A finished
 * extension opens again on its debrief (`done`, see ExtensionPlayClient).
 */
export default async function OperatorsExtensionPage({ params }: { params: Promise<{ module: string }> }) {
  const { module } = await params;
  const n = Number(module);
  const moduleNo = Number.isInteger(n) && n > 0 ? n : 0;
  const ext = extensionFor(moduleNo);
  if (!ext) notFound();

  const { userId } = await requireCourse("cyberstart", `/operators/extension/${moduleNo}`);

  const [p, finished] = await Promise.all([
    getPortfolio().catch(() => null),
    extensionsDoneFor(userId).catch(() => new Set<number>()),
  ]);
  const done = new Set((p?.findings ?? []).map((f) => f.module));
  const title = CURRICULUM.find((m) => m.no === moduleNo)?.title ?? `Module ${moduleNo}`;
  const code = `M${String(moduleNo).padStart(2, "0")}`;

  if (!extensionOpen(moduleNo, EXTENSION_MODULES, done)) {
    return (
      <div className="oxt">
        <div className="oxt-locked">
          <div className="k">Extension · {code}+ · optional</div>
          <h1>{ext.title} opens after {code}</h1>
          <p>
            This is a harder job on {title}. Clear Module {String(moduleNo).padStart(2, "0")} first, then come back to solidify everything you learned there. About {ext.minutes} minutes.
          </p>
          <div className="row">
            <Link className="oxt-btn" data-tone="world" href={`/operators/play/${moduleNo}`}>
              Go to Module {String(moduleNo).padStart(2, "0")} →
            </Link>
            <Link className="oxt-btn" data-tone="ghost" href="/operators/portfolio">
              Back to the portfolio
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <ExtensionPlayClient moduleNo={moduleNo} callsign={p?.callsign ?? "OPERATOR"} done={finished.has(moduleNo)} />;
}
