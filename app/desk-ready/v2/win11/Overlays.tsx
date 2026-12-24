"use client";

/* Things that float: context menus, message boxes, Quick Settings, the
 * calendar, Alt+Tab, Task View, and the lock / sleep / shut down screens. */

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { APP_NAMES } from "./controller";
import { trackDrag, useSim } from "./ctx";
import { AppGlyph, Avatar, Caption, FileGlyph, Ico, NotepadGlyph } from "./icons";
import { altTabOrder } from "./wm";
import type { ContextMenu, MenuItem } from "./types";
import { OutlookMark } from "./outlook/bits";
import { OI } from "./outlook/olIcons";
import { calOf, hm } from "./outlook/cal";
import { SCREEN_H, SCREEN_W } from "./wm";

const MENU_ICONS: Record<string, () => ReactNode> = {
  cut: () => Ico.cut(),
  copy: () => Ico.copy(),
  paste: () => Ico.paste(),
  rename: () => Ico.rename(),
  share: () => Ico.share(),
  delete: () => Ico.delete(),
  open: () => Ico.open(),
  openWith: () => Ico.openWith(),
  properties: () => Ico.properties(),
  copyPath: () => Ico.copyPath(),
  zip: () => Ico.zip(),
  more: () => Ico.moreOptions(),
  undo: () => Ico.undo(),
  restore: () => Ico.restoreItem(),
  emptyBin: () => Ico.emptyBin(),
  view: () => Ico.view2(),
  sort: () => Ico.sortBy(),
  group: () => Ico.groupBy(),
  refresh: () => Ico.refreshMenu(),
  new: () => Ico.newItem(),
  display: () => Ico.display(),
  personalise: () => Ico.personalise(),
  folder: () => Ico.folderLine(),
  text: () => Ico.textDoc(),
  check: () => Ico.check(),
  notepad: () => <NotepadGlyph size={16} />,
  selectAll: () => Ico.view2(),
  pin: () => Ico.pin(16),
  olReply: () => OI.reply(16),
  olReplyAll: () => OI.replyAll(16),
  olForward: () => OI.forward(16),
  olArchive: () => OI.archive(16),
  olFolder: () => OI.folder(16),
  olFlag: () => OI.flag(16),
  olPin: () => OI.pin(16),
  olReport: () => OI.report(16),
  olJunk: () => OI.junk(16),
  olMail: () => OI.envelope(16),
  olRead2: () => OI.envelopeOpen(16),
  olInbox: () => OI.inbox(16),
  olPlus: () => OI.plus(16),
  olCalendar: () => OI.myDay(16),
  olEye: () => OI.eye(16),
  olDownload: () => OI.download(16),
  olPrint: () => OI.print(16),
  olComputer: () => Ico.display(16),
  olCloud: () => OI.globe(16),
  olRules: () => OI.rules(16),
  olQuick: () => OI.quickSteps(16),
  olRead: () => OI.readAloud(16),
  olClock: () => OI.myDay(16),
  olSignature: () => OI.signature(16),
  olGear: () => OI.gear(16),
};

/* ---------- context menu ---------- */

/** The choices the keyboard can land on, and the keys that move between them. */
const MENU_KEYS = ".w11-menu-ico:not(:disabled), .w11-mi:not(:disabled)";
const MENU_MOVES = ["ArrowDown", "ArrowUp", "Home", "End"];

function MenuList({ items, onRun, name }: { items: MenuItem[]; onRun: (item: MenuItem) => void; name: string }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <>
      {items.map((it) => {
        if ("sep" in it) return <div key={it.id} className="w11-mi-sep" />;
        const hasSub = !!it.submenu?.length;
        /* A submenu sits beside its item, not inside it: a button may not hold buttons. */
        const item = (
          <button
            key={it.id}
            className="w11-mi"
            data-sim={`menu.${it.id}`}
            disabled={it.disabled}
            data-open={open === it.id}
            onPointerEnter={() => setOpen(hasSub ? it.id : null)}
            onClick={(e) => {
              e.stopPropagation();
              if (hasSub) setOpen(it.id);
              else onRun(it);
            }}
          >
            <span className="w11-mi-ico">{it.checked ? Ico.check() : it.icon?.startsWith("file:") ? <FileGlyph name={it.icon.slice(5)} size={16} /> : it.icon && MENU_ICONS[it.icon] ? MENU_ICONS[it.icon]() : null}</span>
            <span className="w11-mi-label">{it.label}</span>
            {it.shortcut && <span className="w11-mi-key">{it.shortcut}</span>}
            {hasSub && <span className="w11-mi-key">{Ico.chevronRight(12)}</span>}
          </button>
        );
        if (!hasSub) return item;
        return (
          <div key={it.id} className="w11-mi-wrap">
            {item}
            {open === it.id && (
              <div className="w11-menu w11-acrylic w11-sub" onClick={(e) => e.stopPropagation()}>
                <MenuList items={it.submenu!} onRun={onRun} name={name} />
              </div>
            )}
          </div>
        );
      })}
    </>
  );
}

export function MenuLayer() {
  const { ctl, s } = useSim();
  const m = s.menu;
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  useLayoutEffect(() => {
    if (!m || !ref.current) return setPos(null);
    const w = ref.current.offsetWidth;
    const h = ref.current.offsetHeight;
    let x = m.x;
    let y = m.y;
    if (x + w > SCREEN_W - 4) x = Math.max(4, m.dropdown ? SCREEN_W - 4 - w : x - w);
    if (y + h > SCREEN_H - 52) y = Math.max(4, m.dropdown ? SCREEN_H - 52 - h : y - h);
    setPos({ x, y });
  }, [m]);
  /* A menu dropped from a button takes the keyboard, as in Windows: Tab
   * and the arrow keys move through its choices, and Enter picks one. Not
   * when the keyboard is in a text box (typing carries on there). */
  useEffect(() => {
    const el = ref.current;
    if (!m?.dropdown || !pos || !el || el.contains(document.activeElement)) return;
    const a = document.activeElement as HTMLElement | null;
    if (a && (a.matches("input, textarea, select") || a.isContentEditable)) return;
    el.querySelector<HTMLElement>(MENU_KEYS)?.focus({ preventScroll: true });
  }, [m, pos]);
  if (!m) return null;
  const run = (it: MenuItem) => {
    if ("sep" in it) return;
    ctl.closeMenu();
    ctl.emit({ type: "menuChosen", menu: m.name, item: it.id });
    it.run?.();
  };
  return (
    <div
      ref={ref}
      className="w11-menu w11-acrylic"
      data-sim={`menu`}
      style={{ left: pos?.x ?? m.x, top: pos?.y ?? m.y, visibility: pos ? "visible" : "hidden" }}
      onPointerDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => e.preventDefault()}
      onBlur={(e) => {
        // The keyboard moved on to something else (Tab past the last choice): the menu closes.
        const to = e.relatedTarget as Node | null;
        if (to && !e.currentTarget.contains(to)) ctl.closeMenu();
      }}
      onKeyDown={(e) => {
        const i = MENU_MOVES.indexOf(e.key);
        if (i < 0) return;
        const all = [...e.currentTarget.querySelectorAll<HTMLElement>(MENU_KEYS)].filter((x) => !x.closest(".w11-sub"));
        const at = all.indexOf(document.activeElement as HTMLElement);
        const next = i === 0 ? at + 1 : i === 1 ? (at < 0 ? all.length - 1 : at - 1) : i === 2 ? 0 : all.length - 1;
        all[(next + all.length) % all.length]?.focus({ preventScroll: true });
        e.preventDefault();
      }}
    >
      {m.iconRow && (
        <div className="w11-menu-icons">
          {m.iconRow.map((b) => (
            <button
              key={b.id}
              className="w11-menu-ico"
              title={b.label}
              aria-label={b.label}
              data-sim={`menu.${b.id}`}
              disabled={b.disabled}
              onClick={() => {
                ctl.closeMenu();
                ctl.emit({ type: "menuChosen", menu: m.name, item: b.id });
                b.run();
              }}
            >
              {MENU_ICONS[b.icon]?.()}
            </button>
          ))}
        </div>
      )}
      <MenuList items={m.items} onRun={run} name={m.name} />
    </div>
  );
}

export function openMenuAt(ctl: ReturnType<typeof useSim>["ctl"], menu: ContextMenu) {
  ctl.openMenu(menu);
}

/* ---------- message boxes ---------- */

export function Dialogs() {
  const { ctl, s, scale } = useSim();
  const [offset, setOffset] = useState<Record<string, { x: number; y: number }>>({});
  if (!s.dialogs.length) return null;
  return (
    <>
      <div className="w11-modal-back" onPointerDown={(e) => e.stopPropagation()} />
      {s.dialogs.map((d, i) => {
        const w = d.buttons.length > 2 && d.buttons.some((b) => b.label.length > 14) ? 460 : 420;
        const o = offset[d.id] ?? { x: 0, y: 0 };
        const stack = d.buttons.some((b) => b.label.length > 14);
        return (
          <div
            key={d.id}
            className="w11-dlg"
            data-sim="dialog"
            role="dialog"
            aria-label={d.title}
            style={{ width: w, left: (SCREEN_W - w) / 2 + o.x + i * 16, top: 200 + o.y + i * 16 }}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.stopPropagation();
                const cancel = d.buttons.find((b) => ["no", "cancel", "ok", "skip"].includes(b.id)) ?? d.buttons[d.buttons.length - 1];
                ctl.closeDialog(d.id, cancel?.id);
              }
            }}
          >
            <div
              className="w11-titlebar"
              onPointerDown={(e) => {
                const start = o;
                trackDrag(e, scale, (dx, dy) => setOffset((x) => ({ ...x, [d.id]: { x: start.x + dx, y: start.y + dy } })), () => {});
              }}
            >
              <div className="w11-titlebar-text">{d.title}</div>
              <div className="w11-caps">
                <button className="w11-cap" data-cap="close" aria-label="Close" data-sim="dialog.close" onClick={() => ctl.closeDialog(d.id, d.buttons.find((b) => ["no", "cancel", "ok"].includes(b.id))?.id)}>
                  <Caption.close />
                </button>
              </div>
            </div>
            <div className="w11-msg">
              {d.icon === "warning" && Ico.warning()}
              {d.icon === "info" && Ico.info()}
              {d.icon === "error" && Ico.errorIcon()}
              {d.icon === "question" && Ico.question()}
              <div>
                {d.heading && <h3>{d.heading}</h3>}
                <div>{d.body}</div>
              </div>
            </div>
            <div className="w11-msg-foot" data-stack={stack}>
              {d.buttons.map((b) => (
                <button key={b.id} className="w11-btn" data-primary={!!b.primary} data-sim={`dialog.${b.id}`} autoFocus={b.primary} onClick={() => ctl.closeDialog(d.id, b.id)}>
                  {b.label}
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </>
  );
}

/* ---------- Quick Settings, calendar, overflow, widgets ---------- */

export function Flyouts() {
  const { ctl, s, clock } = useSim();
  const f = s.flyout;
  if (!f || f === "taskview") return f === "taskview" ? <TaskView /> : null;
  const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();
  if (f === "quick") {
    const q = s.quick;
    const tile = (key: "wifi" | "bluetooth" | "airplane" | "saver", label: string, icon: ReactNode) => (
      <button
        className="w11-qs-tile"
        data-on={q[key]}
        data-sim={`quick.${key}`}
        onClick={() => ctl.set((x) => ({ ...x, quick: { ...x.quick, [key]: !x.quick[key] } }))}
      >
        <span className="w11-qs-btn">{icon}</span>
        {label}
      </button>
    );
    return (
      <div className="w11-flyout w11-acrylic w11-qs" data-sim="quick" onPointerDown={stop}>
        <div className="w11-qs-grid">
          {tile("wifi", q.wifi ? "Northfield-Office" : "Wi-Fi", Ico.wifi(18))}
          {tile("bluetooth", "Bluetooth", Ico.bluetooth(18))}
          {tile("airplane", "Flight mode", Ico.airplane(18))}
          {tile("saver", "Energy saver", Ico.leaf(18))}
          <button className="w11-qs-tile" data-sim="quick.accessibility" onClick={() => ctl.info("display")}>
            <span className="w11-qs-btn">{Ico.accessibility(18)}</span>
            Accessibility
          </button>
          <button className="w11-qs-tile" data-sim="quick.nightlight" onClick={() => ctl.info("display")}>
            <span className="w11-qs-btn">{Ico.sun(18)}</span>
            Night light
          </button>
        </div>
        <div className="w11-qs-slider">
          {Ico.sun(18)}
          <input type="range" min={0} max={100} value={q.brightness} aria-label="Brightness" onChange={(e) => ctl.set((x) => ({ ...x, quick: { ...x.quick, brightness: +e.target.value } }))} />
        </div>
        <div className="w11-qs-slider">
          {q.volume === 0 ? Ico.muted(18) : Ico.volume(18)}
          <input type="range" min={0} max={100} value={q.volume} aria-label="Volume" onChange={(e) => ctl.set((x) => ({ ...x, quick: { ...x.quick, volume: +e.target.value } }))} />
          <span style={{ width: 24, textAlign: "right" }}>{q.volume}</span>
        </div>
        <div className="w11-qs-foot">
          <span style={{ display: "flex", alignItems: "center", gap: 8 }}>{Ico.battery(18)} 84%</span>
          <span style={{ display: "flex", gap: 4 }}>
            <button className="w11-navbtn" aria-label="Edit quick settings" onClick={() => ctl.info("display")}>{Ico.edit(16)}</button>
            <button className="w11-navbtn" aria-label="All settings" onClick={() => ctl.openApp("settings")}>{Ico.settingsLine(16)}</button>
          </span>
        </div>
      </div>
    );
  }
  if (f === "calendar") {
    const d = new Date(clock);
    const first = new Date(d.getFullYear(), d.getMonth(), 1);
    const lead = (first.getDay() + 6) % 7;
    const days = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    const cells: { n: number; dim?: boolean; today?: boolean }[] = [];
    const prevDays = new Date(d.getFullYear(), d.getMonth(), 0).getDate();
    for (let i = lead; i > 0; i--) cells.push({ n: prevDays - i + 1, dim: true });
    for (let i = 1; i <= days; i++) cells.push({ n: i, today: i === d.getDate() });
    while (cells.length % 7) cells.push({ n: cells.length - days - lead + 1, dim: true });
    return (
      <div className="w11-flyout w11-cal" style={{ background: "transparent", overflow: "visible" }} data-sim="calendar" onPointerDown={stop}>
        <div className="w11-cal-notes w11-acrylic">
          <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 600 }}>
            Notifications <span style={{ fontWeight: 400, color: "#5d5d5d" }}>Clear all</span>
          </div>
          <div style={{ color: "#5d5d5d", marginTop: 18, textAlign: "center", fontSize: 12 }}>No new notifications</div>
        </div>
        <div className="w11-acrylic" style={{ borderRadius: 8 }}>
          <div className="w11-cal-head">{d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</div>
          <div style={{ padding: "10px 18px 0", fontWeight: 600 }}>{d.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}</div>
          <div className="w11-cal-grid">
            {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((x) => (
              <b key={x}>{x}</b>
            ))}
            {cells.map((c, i) => (
              <span key={i} data-dim={!!c.dim} data-today={!!c.today}>
                {c.n}
              </span>
            ))}
          </div>
        </div>
      </div>
    );
  }
  if (f === "overflow") {
    return (
      <div className="w11-flyout w11-acrylic w11-overflow" style={{ right: 250 }} data-sim="overflow" onPointerDown={stop}>
        <button className="w11-tbb" aria-label="Security" title="Windows Security: no actions needed" onClick={() => ctl.info("network")}>
          <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M10 2l6 2.5v5c0 4-2.7 7-6 8.5-3.3-1.5-6-4.5-6-8.5v-5z" fill="#0067c0" />
            <path d="M7 10l2 2 4-4" stroke="#fff" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          </svg>
        </button>
        <button className="w11-tbb" aria-label="Bluetooth" title="Bluetooth" onClick={() => ctl.setFlyout("quick")}>
          {Ico.bluetooth(18)}
        </button>
      </div>
    );
  }
  if (f === "widgets") {
    return (
      <div className="w11-flyout w11-acrylic w11-widgets" data-sim="widgets" onPointerDown={stop}>
        <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 12 }}>{new Date(clock).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}</div>
        <div style={{ display: "flex", alignItems: "center", gap: 14, background: "rgba(255,255,255,.7)", borderRadius: 8, padding: 16 }}>
          <AppGlyph app="weather" size={48} />
          <div>
            <div style={{ fontSize: 26, fontWeight: 600 }}>9°C</div>
            <div style={{ color: "#5d5d5d" }}>Leicester, partly cloudy</div>
          </div>
        </div>
        <p style={{ color: "#3b3b3b", margin: "14px 2px 0" }}>Widgets show the weather, news and your calendar at a glance.</p>
      </div>
    );
  }
  if (f === "user" || f === "power") return null;
  return null;
}

/* ---------- Windows notifications (a new email) ---------- */

export function Toasts() {
  const { ctl, s } = useSim();
  if (!s.toasts.length) return null;
  return (
    <div className="w11-toasts" onPointerDown={(e) => e.stopPropagation()}>
      {s.toasts.map((t) =>
        t.app === "reminder" ? (
          <div key={t.id} className="w11-toast w11-acrylic" role="alert" data-sim={`toast.reminder.${t.eventId}`}>
            <div className="w11-toast-head">
              <OutlookMark size={16} />
              <span>Outlook</span>
              <span style={{ flex: 1 }} />
              <button className="w11-toast-x" aria-label="Dismiss" data-sim="toast.reminder.x" onClick={() => t.eventId && ctl.cal.dismiss(t.eventId)}>
                {OI.close(10)}
              </button>
            </div>
            <div className="w11-toast-body w11-toast-rem">
              <b>{t.title}</b>
              <span>{reminderWhen(s.mail, t.eventId, ctl.now())}</span>
              <span>{t.body}</span>
            </div>
            <div className="w11-toast-btns">
              {isTeamsEvent(s.mail, t.eventId) && (
                <button className="w11-btn" data-primary="true" data-sim="toast.reminder.join" onClick={() => t.eventId && ctl.cal.joinFromReminder(t.eventId)}>
                  Join
                </button>
              )}
              <button className="w11-btn" data-sim="toast.reminder.dismiss" onClick={() => t.eventId && ctl.cal.dismiss(t.eventId)}>
                Dismiss
              </button>
            </div>
          </div>
        ) : t.app === "teams" ? (
          <div key={t.id} className="w11-toast w11-acrylic" role="status" data-sim={`toast.teams.${t.chatId ?? t.channelId ?? t.id}`}>
            <div className="w11-toast-head">
              <AppGlyph app="teams" size={16} />
              <span>Microsoft Teams</span>
              <span style={{ flex: 1 }} />
              <button className="w11-toast-x" aria-label="Dismiss" onClick={() => ctl.set((x) => ({ ...x, toasts: x.toasts.filter((y) => y.id !== t.id) }))}>
                {OI.close(10)}
              </button>
            </div>
            <button className="w11-toast-body" data-sim="toast.teams.open" onClick={() => ctl.teams.toastClick(t.id)}>
              <b>{t.title}</b>
              <span>{t.body}</span>
            </button>
          </div>
        ) : (
        <div key={t.id} className="w11-toast w11-acrylic" role="status" data-sim={`toast.${t.msgId ?? t.id}`}>
          <div className="w11-toast-head">
            <OutlookMark size={16} />
            <span>Outlook</span>
            <span style={{ flex: 1 }} />
            <button className="w11-toast-x" aria-label="Dismiss" data-sim="toast.dismiss" onClick={() => ctl.mail.dismissToast(t.id)}>
              {OI.close(10)}
            </button>
          </div>
          <button className="w11-toast-body" data-sim="toast.open" onClick={() => ctl.mail.toastClick(t.id)}>
            <b>{t.title}</b>
            <span>{t.body}</span>
          </button>
        </div>
        ),
      )}
    </div>
  );
}

function isTeamsEvent(mail: import("./outlook/mail").MailState, eventId?: string): boolean {
  return !!calOf(mail).events.find((e) => e.id === eventId)?.teams;
}
function reminderWhen(mail: import("./outlook/mail").MailState, eventId: string | undefined, now: number): string {
  const e = calOf(mail).events.find((x) => x.id === eventId);
  if (!e) return "";
  const mins = Math.round((e.start - now) / 60_000);
  const at = `${hm(e.start)} to ${hm(e.end)}`;
  return mins > 0 ? `In ${mins} minute${mins === 1 ? "" : "s"}, ${at}` : mins === 0 ? `Now, ${at}` : `Started ${-mins} minute${mins === -1 ? "" : "s"} ago, ${at}`;
}

/* ---------- Task View ---------- */

function Thumb({ app, title }: { app: string; title: string }) {
  return (
    <div className="w11-at-thumb">
      <div style={{ height: 14, background: app === "notepad" ? "#d6e1ec" : "#ccdeec" }} />
      <div style={{ display: "grid", placeItems: "center", height: 100 }}>
        <AppGlyph app={app} size={40} />
      </div>
      <span style={{ position: "absolute", left: 6, bottom: 4, fontSize: 10, color: "#5d5d5d" }}>{title}</span>
    </div>
  );
}

function TaskView() {
  const { ctl, s } = useSim();
  const order = altTabOrder(s.wm);
  return (
    <div className="w11-taskview" data-sim="taskview" onPointerDown={() => ctl.setFlyout(null)}>
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", justifyContent: "center", maxWidth: 1100 }}>
        {order.length === 0 && <div style={{ color: "#1b1b1b", fontSize: 15 }}>No open windows. Open an app from the taskbar or the Start menu.</div>}
        {order.map((w) => {
          const app = w.app === "app" ? w.appKey ?? "app" : w.app;
          return (
            <button
              key={w.id}
              className="w11-at-item w11-acrylic"
              data-sim={`taskview.item.${app}`}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => {
                ctl.setFlyout(null);
                ctl.focusWin(w.id);
              }}
            >
              <div className="w11-at-title">
                <AppGlyph app={app} size={16} /> {w.title}
              </div>
              <Thumb app={app} title={w.title} />
            </button>
          );
        })}
      </div>
      <button
        className="w11-btn"
        style={{ height: 120, width: 200, display: "grid", placeItems: "center", background: "rgba(255,255,255,.6)" }}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => ctl.info("taskviewDesktop")}
      >
        <span style={{ display: "grid", placeItems: "center", gap: 6 }}>
          {Ico.plus(22)}
          New desktop
        </span>
      </button>
    </div>
  );
}

/* ---------- Alt+Tab ---------- */

export function AltTab() {
  const { ctl, s } = useSim();
  if (!s.altTab) return null;
  const order = altTabOrder(s.wm);
  if (!order.length) return null;
  return (
    <div className="w11-alttab w11-acrylic" data-sim="alttab">
      {order.map((w, i) => {
        const app = w.app === "app" ? w.appKey ?? "app" : w.app;
        return (
          <button key={w.id} className="w11-at-item" data-active={i === s.altTab!.index} data-sim={`alttab.item.${app}`} onClick={() => ctl.altTabCommit(i)}>
            <div className="w11-at-title">
              <AppGlyph app={app} size={16} />
              <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{w.title}</span>
            </div>
            <Thumb app={app} title={APP_NAMES[app] ?? w.title} />
          </button>
        );
      })}
    </div>
  );
}

/* ---------- Snap Assist ---------- */

/** After a window snaps to one half, the other windows are offered for the
 *  empty half, as small pictures. Choosing one snaps it there; a click on
 *  the empty space (or Esc) leaves the half empty. */
export function SnapAssist() {
  const { ctl, s } = useSim();
  const sa = s.snapAssist;
  if (!sa) return null;
  const wins = s.wm.wins.filter((w) => w.id !== sa.from && !w.minimised).sort((a, b) => b.z - a.z);
  if (!wins.length) return null;
  return (
    <div
      className="w11-snapassist"
      data-side={sa.side}
      data-sim="snapassist"
      onPointerDown={(e) => {
        // The screen under it closes menus, Snap Assist included, on pointerdown:
        // let that through and a picture is gone before its click lands.
        e.stopPropagation();
        if (e.target === e.currentTarget) ctl.closeSnapAssist();
      }}
    >
      {wins.map((w) => {
        const app = w.app === "app" ? w.appKey ?? "app" : w.app;
        return (
          <button key={w.id} className="w11-sa-item" data-sim={`snapassist.${w.id}`} data-app={app} onClick={() => ctl.snapAssistPick(w.id)}>
            <div className="w11-at-title">
              <AppGlyph app={app} size={16} />
              <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{w.title}</span>
            </div>
            <Thumb app={app} title={APP_NAMES[app] ?? w.title} />
          </button>
        );
      })}
    </div>
  );
}

/* ---------- lock, sleep, shut down ---------- */

export function PowerLayer() {
  const { ctl, s, clock } = useSim();
  const [signIn, setSignIn] = useState(false);
  const d = new Date(clock);
  const time = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  const date = d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  if (s.power === "on") return null;
  if (s.power === "locked") {
    if (signIn)
      return (
        <div className="w11-signin" data-sim="signin">
          <Avatar size={160} />
          <h2>Jordan Miles</h2>
          <button
            className="w11-btn"
            data-primary="true"
            data-sim="signin.button"
            autoFocus
            onClick={() => {
              setSignIn(false);
              ctl.power("signIn");
            }}
          >
            Sign in
          </button>
          <span style={{ opacity: 0.85, fontSize: 13 }}>This practice computer has no password.</span>
        </div>
      );
    return (
      <div className="w11-lock" data-sim="lockscreen" onClick={() => setSignIn(true)} onKeyDown={() => setSignIn(true)} tabIndex={0}>
        <div className="w11-lock-time">{time}</div>
        <div className="w11-lock-date">{date}</div>
        <div className="w11-lock-hint">Click anywhere or press a key to sign in again</div>
      </div>
    );
  }
  if (s.power === "sleep")
    return (
      <div className="w11-black" data-sim="sleep" onClick={() => ctl.power("wake")} style={{ cursor: "pointer" }}>
        <span style={{ opacity: 0.6 }}>The computer is asleep. Click to wake it.</span>
      </div>
    );
  if (s.power === "shuttingDown" || s.power === "restarting")
    return (
      <div className="w11-black" data-tone="blue">
        <div className="w11-spinner" />
        {s.power === "shuttingDown" ? "Shutting down" : "Restarting"}
      </div>
    );
  if (s.power === "booting")
    return (
      <div className="w11-black">
        <svg width="64" height="64" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="2" y="2" width="9.5" height="9.5" fill="#3a96dd" />
          <rect x="12.5" y="2" width="9.5" height="9.5" fill="#3a96dd" />
          <rect x="2" y="12.5" width="9.5" height="9.5" fill="#3a96dd" />
          <rect x="12.5" y="12.5" width="9.5" height="9.5" fill="#3a96dd" />
        </svg>
        <div className="w11-spinner" />
      </div>
    );
  return (
    <div className="w11-black">
      <span style={{ opacity: 0.75 }}>The practice computer is switched off.</span>
      <button className="w11-btn" data-sim="power.on" onClick={() => ctl.power("powerOn")} style={{ display: "flex", alignItems: "center", gap: 8 }}>
        {Ico.power(16)} Turn it on
      </button>
    </div>
  );
}
