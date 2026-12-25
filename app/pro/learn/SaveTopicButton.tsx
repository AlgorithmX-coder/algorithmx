"use client";

import "./saved-topics.css";

/* The star that saves a Cyber Pro topic to come back to. Two sizes: "head"
 * (the topic screen's header, with the word Save or Saved beside the star)
 * and "icon" (a row of the contents list, the star alone). The state shows as
 * a filled star and the word, and the button's name says what a press does.
 * Styles: saved-topics.css, prefix pro-save. */

export function StarIcon({ filled, size = 14 }: { filled: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z" />
    </svg>
  );
}

export function saveLabel(saved: boolean, title?: string): string {
  const base = saved ? "Remove from saved" : "Save this topic";
  return title ? `${base}: ${title}` : base;
}

export default function SaveTopicButton({ saved, onToggle, variant = "head", title }: {
  saved: boolean;
  onToggle: () => void;
  variant?: "head" | "icon";
  /** The topic's title, named in the button in a list of several. */
  title?: string;
}) {
  return (
    <button
      type="button"
      className="pro-save"
      data-variant={variant}
      data-saved={saved ? "true" : "false"}
      aria-label={saveLabel(saved, variant === "icon" ? title : undefined)}
      onClick={(e) => { e.stopPropagation(); onToggle(); }}
    >
      <StarIcon filled={saved} size={variant === "icon" ? 15 : 14} />
      {variant === "head" && <span className="pro-save-word" aria-hidden="true">{saved ? "Saved" : "Save"}</span>}
    </button>
  );
}
