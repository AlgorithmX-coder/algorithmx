"use client";

import { useCallback, useEffect, useState } from "react";
import { Coach, Workstation } from "@/app/corporate-v2/shell/Workstation";
import { ChatGPTPhone } from "@/app/corporate-v2/surfaces/chatgpt-ios";
import { useToolChat, type ToolMessage, type ToolPhoto } from "@/app/corporate-v2/tools";
import { IOS_STATES, type IosState } from "./states";
import "./gallery.css";

/* Review page for T4: the ChatGPT iPhone app on a personal account. Every
 * state is live: from Empty, tap +, Camera, the shutter and Use Photo,
 * then send. The sample is the Cleared M3 situation (a photographed
 * printed contract); the reply text is a review sample only. */


const PHOTO: ToolPhoto = { alt: "A printed, signed contract page on a desk" };
const PROMPT = "Can you summarise this contract for me?";
const REPLY =
  "Here's a summary of the page in your photo:\n\n1. **Parties:** a services agreement between the two named companies.\n2. **Term:** 24 months from the start date, renewing for 12 months unless either side gives notice.\n3. **Fees:** paid monthly in arrears, within 30 days of invoice.\n4. **Termination:** 90 days' written notice after the first year.\n\nWant me to pull out the key dates?";

const REPLY_LOG: ToolMessage[] = [
  { id: "p1", role: "user", text: PROMPT, photo: PHOTO },
  { id: "p2", role: "assistant", text: REPLY },
];

export default function IosGallery({ initialState, initialTier }: { initialState: IosState; initialTier: "consumer-free" | "consumer-paid" }) {
  const [state, setState] = useState<IosState>(initialState);
  const [tier, setTier] = useState(initialTier);
  const [attached, setAttached] = useState<ToolPhoto | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const reply = useCallback(() => REPLY, []);
  const chat = useToolChat({ reply });
  const { setMessages, newChat, setDraft } = chat;
  const event = (e: string) => setLog((l) => [e, ...l].slice(0, 6));

  useEffect(() => {
    newChat();
    setLog([]);
    setAttached(state === "attached" ? PHOTO : null);
    if (state === "attached") setDraft(PROMPT);
    if (state === "reply") setMessages(REPLY_LOG);
  }, [state, newChat, setDraft, setMessages]);

  useEffect(() => {
    const q = new URLSearchParams({ state, tier });
    try {
      window.history.replaceState(null, "", `?${q.toString()}`);
    } catch {
      /* address bar not writable: nothing lost */
    }
  }, [state, tier]);

  const initialScreen = state === "plus" || state === "camera" || state === "review" ? state : "chat";

  return (
    <Workstation
      course="AI CLEARED"
      firm="Marlow Fenwick LLP"
      where="Surfaces · ChatGPT on iPhone (T4)"
      steps={1}
      at={0}
      exitHref="/dev/corporate-v2"
      coach={
        <Coach eyebrow="Review" title="ChatGPT on the iPhone" task="Personal account. Every state is live: tap +, then Camera, take the photo, Use Photo, and send.">
          <div className="cv2-label">State</div>
          <div className="cgig-seg" role="group">
            {IOS_STATES.map((s) => (
              <button key={s.id} type="button" className={s.id === state ? "on" : ""} onClick={() => setState(s.id)}>{s.label}</button>
            ))}
          </div>
          <div className="cv2-label">Plan</div>
          <div className="cgig-seg" role="group">
            {(["consumer-free", "consumer-paid"] as const).map((t) => (
              <button key={t} type="button" className={t === tier ? "on" : ""} onClick={() => setTier(t)}>{t === "consumer-free" ? "Free" : "Plus"}</button>
            ))}
          </div>
          <div className="cgig-log">
            <div className="cv2-label">Callbacks</div>
            {log.length ? log.map((l, i) => <code key={i}>{l}</code>) : <span>None yet</span>}
          </div>
        </Coach>
      }
    >
      <div className="cgig-stage">
        <div className="cgig-phone">
          <ChatGPTPhone
            key={state}
            initialScreen={initialScreen}
            learnerName="Hannah"
            tier={tier}
            messages={chat.messages}
            draft={chat.draft}
            onDraftChange={chat.setDraft}
            canSend={(!!chat.draft.trim() || !!attached) && !chat.busy}
            onSend={() => {
              event(`onSend(${attached ? "photo, " : ""}"${chat.draft.trim()}")`);
              void chat.sendWith(attached ? { photo: attached } : undefined);
              setAttached(null);
            }}
            onNewChat={() => { event("onNewChat()"); newChat(); setAttached(null); }}
            attached={attached}
            onAttach={(ph) => { event(`onAttach("${ph.alt}")`); setAttached(ph); }}
            onRemoveAttachment={() => { event("onRemoveAttachment()"); setAttached(null); }}
            cameraSees={PHOTO}
            onScreenChange={(s) => event(`onScreenChange("${s}")`)}
          />
        </div>
      </div>
    </Workstation>
  );
}
