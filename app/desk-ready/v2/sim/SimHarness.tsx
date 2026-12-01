"use client";

import { useEffect, useRef, useState } from "react";
import { Win11, type SimEvent, type SimHandle } from "../win11";

const PULSES = ["taskbar.start", "taskbar.explorer", "explorer.nav.Documents", "explorer.rename", "window.notepad.close", "notepad.menu.file", "saveas.save", "keys.windows"];
const PERFORMS: { label: string; action: string; arg?: unknown }[] = [
  { label: "Open Start", action: "openStart" },
  { label: "Open Timesheets", action: "navigate", arg: "Documents/Timesheets" },
  { label: "Type hello", action: "type", arg: "hello" },
  { label: "Undo", action: "undo" },
  { label: "Save As Timesheets", action: "saveAs", arg: { folder: "Documents/Timesheets", name: "Timesheet 12-12-2022" } },
  { label: "Rename To do list", action: "rename", arg: { path: "Documents/To do list.txt", to: "Monday jobs.txt" } },
  { label: "Delete Phone messages", action: "delete", arg: "Documents/Phone messages.txt" },
  { label: "Restore Phone messages", action: "restore", arg: "Phone messages.txt" },
  { label: "Minimise Notepad", action: "minimise", arg: "notepad" },
  { label: "Alt + Tab", action: "altTab" },
];

function describe(e: SimEvent): string {
  const rest = Object.entries(e)
    .filter(([k]) => k !== "t" && k !== "type")
    .map(([k, v]) => `${k}=${typeof v === "string" ? JSON.stringify(v.length > 40 ? `${v.slice(0, 40)}...` : v) : JSON.stringify(v)}`)
    .join(" ");
  return `${e.type} ${rest}`;
}

export default function SimHarness() {
  const handle = useRef<SimHandle>(null);
  const [log, setLog] = useState<SimEvent[]>([]);
  const [busy, setBusy] = useState(false);
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 900px)");
    const on = () => setNarrow(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  useEffect(() => {
    (window as unknown as { __w11?: SimHandle | null }).__w11 = handle.current;
  });
  return (
    <div className="drsim">
      <style>{`
        .drsim { position: fixed; inset: 0; display: grid; grid-template-columns: 1fr 300px; grid-template-rows: 44px 1fr; background: #F6F4EF; color: #15181E; font-family: system-ui, sans-serif; }
        .drsim header { grid-column: 1 / -1; display: flex; align-items: center; gap: 12px; padding: 0 16px; border-bottom: 1px solid #E4E0D6; font-size: 14px; }
        .drsim header b { font-weight: 650; }
        .drsim main { padding: 12px 16px; min-height: 0; min-width: 0; }
        .drsim aside { border-left: 1px solid #E4E0D6; padding: 10px 12px; overflow-y: auto; font-size: 12px; background: #fff; min-height: 0; }
        .drsim aside h2 { font-size: 12px; text-transform: uppercase; letter-spacing: .06em; color: #6B7280; margin: 10px 0 6px; }
        .drsim aside button { display: inline-block; margin: 0 4px 4px 0; padding: 4px 8px; border: 1px solid #C9C4B8; border-radius: 6px; background: #fff; font-size: 12px; cursor: pointer; }
        .drsim aside button:hover { background: #F4F2EC; }
        .drsim ol { margin: 0; padding-left: 18px; font-family: ui-monospace, Consolas, monospace; font-size: 11px; color: #3B4252; }
        .drsim li { margin-bottom: 3px; word-break: break-word; }
        @media (max-width: 900px) {
          .drsim { position: static; display: block; min-height: 100vh; }
          .drsim aside { border-left: 0; border-top: 1px solid #E4E0D6; }
        }
      `}</style>
      <header>
        <b>Desk Ready v2</b> Windows 11 simulator harness
      </header>
      <main>
        <Win11
          handleRef={handle}
          storageKey="sim-harness"
          seed={{ desktopIcons: ["This PC"] }}
          fit={narrow ? "width" : "contain"}
          onEvent={(e) => setLog((l) => [e, ...l].slice(0, 60))}
        />
      </main>
      <aside>
        <h2>Show me where</h2>
        {PULSES.map((p) => (
          <button key={p} onClick={() => handle.current?.pulse(p)}>
            {p}
          </button>
        ))}
        <h2>Do it for me</h2>
        {PERFORMS.map((p) => (
          <button
            key={p.label}
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await handle.current?.perform(p.action, p.arg);
              } catch (err) {
                console.warn(err);
              }
              setBusy(false);
            }}
          >
            {p.label}
          </button>
        ))}
        <h2>Reset</h2>
        <button
          onClick={() => {
            handle.current?.reset();
            setLog([]);
          }}
        >
          Reset the computer
        </button>
        <h2>Event log (newest first)</h2>
        <ol>
          {log.map((e, i) => (
            <li key={`${e.t}-${i}`}>{describe(e)}</li>
          ))}
        </ol>
      </aside>
    </div>
  );
}
