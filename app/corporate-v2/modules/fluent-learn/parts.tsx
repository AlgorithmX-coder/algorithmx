"use client";

import { useState, type ReactNode } from "react";
import type { TextPart } from "@/app/ai-cleared/engine/types";
import { BrowserFrame, TOOLS, type BrowserTab } from "@/app/corporate-v2/shell/Workstation";
import { ToolApp, type ToolProps } from "@/app/corporate-v2/tools";
import type { ToolId } from "@/app/corporate-v2/shell/Workstation";
import { Desk, type DeskWin } from "./office";
import type { Office } from "./logic";

/* Pieces shared by the four screens: the tool in Edge, the desktop when an
 * Office app is part of the module, and the coach's Before / After switch. */

/** The learner's tool alone in its Edge tab. Read-only by default: nothing
 * is sent and the composer holds only what the screen puts in it. A screen
 * that scripts a reply (M3's fix, UAT 12-14 point 19) passes onSend and
 * canSend to switch the send arrow on; the composer stays the screen's. */
export function ToolInEdge({ tool, learnerName, extraTabs = [], active = "tool", onTab, onCloseTab, children, onSend, canSend = false, ...props }: Omit<ToolProps, "onDraftChange" | "onSend" | "canSend"> & {
  tool: ToolId;
  extraTabs?: BrowserTab[];
  active?: string;
  onTab?: (id: string) => void;
  onCloseTab?: (id: string) => void;
  onSend?: () => void;
  canSend?: boolean;
  /** Panes for the extra tabs. */
  children?: ReactNode;
}) {
  const tl = TOOLS[tool];
  const tabs: BrowserTab[] = [{ id: "tool", title: tl.tabTitle, icon: tl.logo, url: tl.url }, ...extraTabs];
  return (
    <BrowserFrame tabs={tabs} active={active} onTab={onTab} onCloseTab={onCloseTab} initials={learnerName.slice(0, 1).toUpperCase()}>
      <div className="fln-pane" hidden={active !== "tool"}>
        <ToolApp tool={tool} learnerName={learnerName} {...props} onDraftChange={() => undefined} onSend={onSend ?? (() => undefined)} canSend={!!onSend && canSend} />
      </div>
      {children}
    </BrowserFrame>
  );
}

/** The tool in Edge, alone (no Office app in the module), or on the
 * desktop beside the module's Office app, switched with the taskbar. */
export function Screen({ office, edge, app, start = "edge" }: { office: Office | null; edge: ReactNode; app?: ReactNode; start?: DeskWin }) {
  const [win, setWin] = useState<DeskWin>(start);
  if (!office) return <>{edge}</>;
  return (
    <Desk office={office} active={win} onActive={setWin}>
      <div className="fln-fill" hidden={win !== "edge"}>{edge}</div>
      {app && <div className="fln-fill" hidden={win === "edge"}>{app}</div>}
    </Desk>
  );
}

export type Side = "before" | "after";

/** Before / After in the coach. After is open once shown. */
export function SideSwitch({ side, labels, shown, onSide }: { side: Side; labels: [string, string]; shown: boolean; onSide: (s: Side) => void }) {
  return (
    <div className="fln-seg" role="group">
      {(["before", "after"] as const).map((s, i) => (
        <button key={s} type="button" data-on={side === s ? "1" : "0"} aria-pressed={side === s} disabled={s === "after" && !shown} onClick={() => onSide(s)}>
          {labels[i]}
        </button>
      ))}
    </div>
  );
}

/** Text parts as the live player draws them: a marked part stands out. */
export function Parts({ parts }: { parts: TextPart[] }) {
  return (
    <p>
      {parts.map((p, i) => (p.mark ? <span key={i} className="phd">{p.text}</span> : <span key={i}>{p.text}</span>))}
    </p>
  );
}
