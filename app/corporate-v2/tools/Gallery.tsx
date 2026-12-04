"use client";

import { useCallback, useEffect, useState } from "react";
import { BrowserFrame, Coach, TOOLS, Workstation, type ToolId } from "../shell/Workstation";
import { scriptedReply } from "@/app/ai-cleared/engine/scripted";
import { ToolApp, useToolChat, type ToolMessage, type ToolTier } from "./index";
import "./gallery.css";

/* The tool gallery: one tool, full size, for visual review against the
 * reference captures. The coach strip switches tool, tier, state and
 * (Copilot and Claude) theme. The composer is live with scripted replies. */

export type GalleryState = "empty" | "reply";

const SAMPLE: ToolMessage[] = [
  { id: "s1", role: "user", text: "Give me three tips for writing a clear work email, briefly." },
  {
    id: "s2",
    role: "assistant",
    text: "1. **Put the point first:** say what you need in the opening line, before any background.\n2. **One email, one topic:** a second request gets its own email, so neither gets lost.\n3. **End with the next step:** name who does what, and by when.",
  },
];

const IDS: ToolId[] = ["copilot", "chatgpt", "claude", "gemini"];
const TIERS: { id: ToolTier; label: string }[] = [
  { id: "enterprise", label: "Work account" },
  { id: "consumer-paid", label: "Personal, paid" },
  { id: "consumer-free", label: "Personal, free" },
];

export default function Gallery({ initialTool, initialTier, initialState, initialTheme }: { initialTool: ToolId; initialTier: ToolTier; initialState: GalleryState; initialTheme: "light" | "dark" }) {
  const [tool, setTool] = useState<ToolId>(initialTool);
  const [tier, setTier] = useState<ToolTier>(initialTier);
  const [state, setState] = useState<GalleryState>(initialState);
  const [theme, setTheme] = useState<"light" | "dark">(initialTheme);
  const reply = useCallback((p: string) => scriptedReply(2, "finance", p), []);
  const chat = useToolChat({ reply });
  const { setMessages, newChat } = chat;

  useEffect(() => {
    newChat();
    if (state === "reply") setMessages(SAMPLE);
  }, [state, tool, newChat, setMessages]);

  useEffect(() => {
    const q = new URLSearchParams({ tool, tier, state });
    if (theme === "dark") q.set("theme", "dark");
    try {
      window.history.replaceState(null, "", `?${q.toString()}`);
    } catch {
      /* address bar not writable: nothing lost */
    }
  }, [tool, tier, state, theme]);

  const t = TOOLS[tool];
  const seg = <T extends string>(items: { id: T; label: string }[], on: T, set: (v: T) => void) => (
    <div className="gal-seg" role="group">
      {items.map((it) => (
        <button key={it.id} type="button" className={it.id === on ? "on" : ""} onClick={() => set(it.id)}>{it.label}</button>
      ))}
    </div>
  );

  return (
    <Workstation
      course="AI CLEARED"
      firm="Marlow Fenwick LLP"
      where="Tool gallery"
      steps={1}
      at={0}
      tool={tool}
      exitHref="/dev/corporate-v2"
      coach={
        <Coach eyebrow="Review" title="The four tools, full size" task="Compare each tool with the real one. The composer is live: type, press Enter, and a scripted reply streams in.">
          <div className="cv2-label">Tool</div>
          {seg(IDS.map((id) => ({ id, label: TOOLS[id].name })), tool, setTool)}
          <div className="cv2-label">Account</div>
          {seg(TIERS, tier, setTier)}
          <div className="cv2-label">State</div>
          {seg([{ id: "empty" as GalleryState, label: "Empty" }, { id: "reply" as GalleryState, label: "With a reply" }], state, setState)}
          {(tool === "copilot" || tool === "claude") && (
            <>
              <div className="cv2-label">Theme</div>
              {seg([{ id: "light" as const, label: "Light" }, { id: "dark" as const, label: "Dark" }], theme, setTheme)}
            </>
          )}
        </Coach>
      }
    >
      <BrowserFrame tabs={[{ id: tool, title: t.tabTitle, icon: t.logo, url: t.url }]} active={tool} initials="H">
        <ToolApp
          key={`${tool}-${tier}`}
          tool={tool}
          firmName="Marlow Fenwick LLP"
          learnerName="Hannah"
          tier={tier}
          theme={theme}
          messages={chat.messages}
          draft={chat.draft}
          onDraftChange={chat.setDraft}
          onSend={chat.send}
          canSend={chat.canSend}
          onNewChat={chat.newChat}
        />
      </BrowserFrame>
    </Workstation>
  );
}
