"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ToolMessage } from "./types";

/* A scripted conversation that behaves like the real thing: the user's
 * message lands, the vendor's thinking indicator shows, then the reply
 * streams in word by word. The reply text comes from the caller (the
 * course's scripted replies), so this hook never decides what is said. */

let seq = 0;
const nextId = () => `m${Date.now().toString(36)}${(seq++).toString(36)}`;

export function useToolChat({ reply, onSent, thinkMs = 1300, wordMs = 28 }: {
  /** What the tool answers to this prompt. */
  reply: (prompt: string) => string;
  /** Called with the prompt the moment it is sent (marking hooks in here). */
  onSent?: (prompt: string) => void;
  thinkMs?: number;
  wordMs?: number;
}) {
  const [messages, setMessages] = useState<ToolMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const run = useRef(0);
  const timers = useRef<number[]>([]);

  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  useEffect(() => clear, []);

  const wait = (ms: number) => new Promise<void>((res) => { timers.current.push(window.setTimeout(res, ms)); });

  const send = useCallback(async () => {
    const prompt = draft.trim();
    if (!prompt || busy) return;
    const my = ++run.current;
    const aiId = nextId();
    setDraft("");
    setBusy(true);
    setMessages((m) => [...m, { id: nextId(), role: "user", text: prompt }, { id: aiId, role: "assistant", text: "", pending: true }]);
    onSent?.(prompt);
    await wait(thinkMs);
    if (run.current !== my) return;
    const words = reply(prompt).split(/(?<=\s)/);
    let acc = "";
    for (let i = 0; i < words.length; i++) {
      acc += words[i];
      /* a few words per tick, like a real token stream */
      if (i % 2 === 1 || i === words.length - 1) {
        const text = acc;
        setMessages((m) => m.map((x) => (x.id === aiId ? { ...x, text } : x)));
        await wait(wordMs + Math.random() * wordMs);
        if (run.current !== my) return;
      }
    }
    setMessages((m) => m.map((x) => (x.id === aiId ? { ...x, pending: false } : x)));
    setBusy(false);
  }, [draft, busy, reply, onSent, thinkMs, wordMs]);

  const newChat = useCallback(() => {
    run.current++;
    clear();
    setMessages([]);
    setDraft("");
    setBusy(false);
  }, []);

  return { messages, setMessages, draft, setDraft, send, newChat, busy, canSend: !!draft.trim() && !busy };
}
