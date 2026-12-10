"use client";

import Link from "next/link";
import type { Tool } from "@/app/ai-cleared/engine/types";
import { TOOLS } from "@/app/corporate-v2/shell/Workstation";
import "./tool-switch.css";

/* The top right of the AI Fluent course home: the tool the learner
 * practises on, with its real logo and name, and Change, which opens the
 * picker and comes back. A client file only because TOOLS lives in one. */
export default function ToolSwitch({ tool, href }: { tool: Tool; href: string }) {
  const t = TOOLS[tool];
  return (
    <Link href={href} className="fts" data-tool={tool} aria-label={`Your AI tool: ${t.name}. Change it`} title="Change the AI tool you practise on">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="fts-logo" src={t.logo} alt="" width={22} height={22} />
      <span className="fts-name">{t.name}</span>
      <span className="fts-change">Change</span>
    </Link>
  );
}
