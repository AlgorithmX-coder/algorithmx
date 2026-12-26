"use client";

/* The choice at the end of a module that has an Extension (owner ruling
 * 2026-12-26): move on to the next module, or solidify everything you have
 * learnt with the extension. Both are one tap; neither is pushed. Shown on
 * the module's report screen in place of the single "next" button. */

import Link from "next/link";
import "./choice.css";
import { CURRICULUM } from "../curriculum";
import { extensionCode, extensionFor, extensionHref } from "./index";

const pad = (n: number) => String(n).padStart(2, "0");

export default function ModuleFinishChoice({ moduleNo, accent }: { moduleNo: number; accent: string }) {
  const ext = extensionFor(moduleNo);
  if (!ext) return null;
  const next = CURRICULUM.find((m) => m.no === moduleNo + 1) ?? null;
  return (
    <section className="oxc" style={{ ["--oxc-world" as string]: accent }} aria-labelledby="oxc-h">
      <div className="oxc-k">Module {pad(moduleNo)} cleared</div>
      <h2 id="oxc-h" className="oxc-h">What next?</h2>
      <div className="oxc-grid">
        {next ? (
          <Link className="oxc-card" data-kind="next" href={`/operators/play/${next.no}`}>
            <span className="oxc-tag">Move on</span>
            <span className="oxc-t">Module {pad(next.no)} · {next.title}</span>
            <span className="oxc-d">Carry straight on with the next part of the course.</span>
            <span className="oxc-go">Start Module {pad(next.no)} →</span>
          </Link>
        ) : (
          <Link className="oxc-card" data-kind="next" href="/operators/portfolio">
            <span className="oxc-tag">Move on</span>
            <span className="oxc-t">Back to the posting</span>
            <span className="oxc-d">See everything you have cleared on your portfolio.</span>
            <span className="oxc-go">Open the portfolio →</span>
          </Link>
        )}
        <Link className="oxc-card" data-kind="ext" href={extensionHref(moduleNo)}>
          <span className="oxc-tag">
            <i aria-hidden="true">+</i>Extension · optional
          </span>
          <span className="oxc-t">Solidify everything you&rsquo;ve learnt</span>
          <span className="oxc-d">
            {extensionCode(moduleNo)} {ext.title}. {ext.solidify} About {ext.minutes} minutes.
          </span>
          <span className="oxc-go">Try the extension →</span>
        </Link>
      </div>
      <Link className="oxc-back" href="/operators/portfolio">
        Or go back to the portfolio
      </Link>
    </section>
  );
}
