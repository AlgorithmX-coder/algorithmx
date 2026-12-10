"use client";

import Link from "next/link";
import type { Tool } from "@/app/ai-cleared/engine/types";
import { TOOLS } from "@/app/corporate-v2/shell/Workstation";

/* "Your AI tool" on the AI Fluent course home: the learner's tool with its
 * real logo and name, and Change tool. A client file only because TOOLS
 * lives in one. Styled by fluent-home.css (fh-). */
export default function FluentToolCard({ tool, href }: { tool: Tool; href: string }) {
  const t = TOOLS[tool];
  return (
    <div className="fh-box" data-tool={tool}>
      <span className="fh-lab">Your AI tool</span>
      <div className="fh-toolrow">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="fh-toollogo" src={t.logo} alt="" width={44} height={44} />
        <div>
          <h4>{t.name}</h4>
          <p>Every practice screen is a copy of it.</p>
        </div>
      </div>
      <p className="fh-more"><Link href={href} className="fh-linkish">Change tool</Link></p>
    </div>
  );
}
