"use client";

/* Small shared pieces: the avatar, attachment chips, the Fluent dialog
 * and the app icon. */

import type { MouseEvent as RMouseEvent, ReactNode } from "react";
import { FileGlyph, OutlookMark } from "../icons";

export { OutlookMark };
import { CLOUD_ACCESS_LABEL, avatarColour, fmtSize, initials, type Attachment, type Person } from "./mail";
import { OI } from "./olIcons";
import type { OutlookPrompt } from "../types";

export function Avatar({ p, size = 32 }: { p: Person; size?: number }) {
  return (
    <span className="olk-av" style={{ width: size, height: size, background: avatarColour(p), fontSize: Math.round(size * 0.4) }} aria-hidden="true">
      {initials(p)}
    </span>
  );
}

export function AttachmentChip({
  a,
  sim,
  onOpen,
  onMenu,
  onRemove,
}: {
  a: Attachment;
  sim: string;
  onOpen?: () => void;
  onMenu?: (e: RMouseEvent) => void;
  onRemove?: () => void;
}) {
  return (
    <div className="olk-att" data-sim={sim} data-cloud={a.cloud ? a.cloud.access : undefined} title={a.name} onContextMenu={(e) => onMenu?.(e)}>
      <button className="olk-att-main" onClick={onOpen} data-sim={`${sim}.open`}>
        <span className="olk-att-ico">
          <FileGlyph name={a.name} size={28} />
          {a.cloud && (
            <span className="olk-att-cloud" aria-label="Cloud attachment">
              <svg width="13" height="13" viewBox="0 0 16 16" aria-hidden>
                <path d="M4.6 12.5h7.2a2.8 2.8 0 0 0 .5-5.6 4 4 0 0 0-7.4-1A3.3 3.3 0 0 0 4.6 12.5z" fill="#0F6CBD" stroke="#fff" strokeWidth="1" />
              </svg>
            </span>
          )}
        </span>
        <span className="olk-att-text">
          <span className="olk-att-name">{a.name}</span>
          <span className="olk-att-size" data-sim={`${sim}.access`}>{a.cloud ? CLOUD_ACCESS_LABEL[a.cloud.access] : fmtSize(a)}</span>
        </span>
      </button>
      {onMenu && (
        <button className="olk-att-more" aria-label={`More options for ${a.name}`} title="More actions" data-sim={`${sim}.menu`} onClick={(e) => onMenu(e)}>
          {OI.chevronDown(12)}
        </button>
      )}
      {onRemove && (
        <button className="olk-att-more" aria-label={`Remove ${a.name}`} title="Remove attachment" data-sim={`${sim}.remove`} onClick={onRemove}>
          {OI.close(12)}
        </button>
      )}
    </div>
  );
}

export function Prompt({ p, onButton }: { p: OutlookPrompt; onButton: (id: string) => void }) {
  return (
    <div className="olk-modal" onPointerDown={(e) => e.stopPropagation()}>
      <div className="olk-dialog" role="dialog" aria-label={p.title} data-sim={`outlook.prompt.${p.kind}`}>
        <div className="olk-dialog-head">
          <h2>{p.title}</h2>
          <button className="olk-ibtn" aria-label="Close" data-sim="outlook.prompt.close" onClick={() => onButton(p.buttons.find((b) => ["cancel", "dontSend", "ok"].includes(b.id))?.id ?? "close")}>
            {OI.close(14)}
          </button>
        </div>
        <p>{p.body}</p>
        <div className="olk-dialog-foot">
          {p.buttons.map((b) => (
            <button key={b.id} className="olk-btn" data-primary={!!b.primary} data-sim={`outlook.prompt.${b.id}`} autoFocus={b.primary} onClick={() => onButton(b.id)}>
              {b.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function RibbonButton({
  sim,
  icon,
  label,
  onClick,
  disabled,
  pressed,
  split,
  onSplit,
  title,
  hideLabel,
  onMouseDown,
}: {
  sim: string;
  icon: ReactNode;
  label: string;
  onClick?: (e: RMouseEvent) => void;
  disabled?: boolean;
  pressed?: boolean;
  split?: boolean;
  onSplit?: (e: RMouseEvent) => void;
  title?: string;
  hideLabel?: boolean;
  onMouseDown?: (e: RMouseEvent) => void;
}) {
  return (
    <span className="olk-rb-wrap" data-split={!!split}>
      <button className="olk-rb" data-sim={sim} disabled={disabled} data-pressed={!!pressed} title={title ?? label} aria-label={label} onClick={onClick} onMouseDown={onMouseDown}>
        <span className="olk-rb-ico">{icon}</span>
        {!hideLabel && <span className="olk-rb-label">{label}</span>}
      </button>
      {split && (
        <button className="olk-rb olk-rb-chev" data-sim={`${sim}.menu`} disabled={disabled} aria-label={`More ${label} options`} title={`More ${label} options`} onClick={onSplit}>
          {OI.chevronDown(10)}
        </button>
      )}
    </span>
  );
}
