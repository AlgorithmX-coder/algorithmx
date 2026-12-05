"use client";

/* The taskbar and the Start menu. */

import { useState, type MouseEvent as RMouseEvent, type ReactNode } from "react";
import { APP_NAMES, PINNED, fmtDate, recentFiles } from "./controller";
import { useSim } from "./ctx";
import { pathOf, type FsNode } from "./fs";
import { AppGlyph, Avatar, BrowserGlyph, ExplorerGlyph, Ico, NodeGlyph, StartGlyph, TaskViewGlyph } from "./icons";
import type { AppKind } from "./wm";
import { unreadInbox } from "./outlook/mail";
import { unreadChannels, unreadChats } from "./teams/tmState";

/* ---------- taskbar ---------- */

export function Taskbar() {
  const { ctl, s, clock, toDesign } = useSim();
  const wins = s.wm.wins;
  const running = (app: AppKind, key?: string) => wins.some((w) => w.app === app && (app !== "app" || w.appKey === key));
  const active = (app: AppKind, key?: string) => {
    const f = wins.find((w) => w.id === s.wm.focus);
    return !!f && !f.minimised && f.app === app && (app !== "app" || f.appKey === key);
  };
  const extra: { app: AppKind; key?: string }[] = [];
  if (running("notepad")) extra.push({ app: "notepad" });
  for (const w of wins) {
    if (w.app === "app" && w.appKey !== "browser" && !extra.some((x) => x.key === w.appKey)) extra.push({ app: "app", key: w.appKey });
  }
  const unread = unreadInbox(s.mail);
  const tmUnread = unreadChats(s.teams) + unreadChannels(s.teams);
  const d = new Date(clock);
  const time = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  const date = d.toLocaleDateString("en-GB");

  const appMenu = (app: AppKind, key: string | undefined, e: RMouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const p = toDesign(e.clientX, e.clientY);
    const name = app === "app" ? APP_NAMES[key ?? ""] : app === "edge" ? "Microsoft Edge" : APP_NAMES[app];
    const mine = wins.filter((w) => w.app === app && (app !== "app" || w.appKey === key));
    ctl.openMenu({
      name: "taskbar.app",
      x: p.x - 100,
      y: p.y - 10,
      dropdown: true,
      items: [
        { id: "open", label: name, icon: undefined, run: () => (app === "explorer" ? ctl.openExplorer() : app === "notepad" ? ctl.openNotepad() : app === "outlook" ? ctl.mail.open() : app === "excel" ? ctl.excel.open() : app === "word" ? ctl.word.open() : app === "edge" ? ctl.edge.open() : app === "teams" ? ctl.teams.open() : app === "copilot" ? ctl.copilot.open() : ctl.openApp(key ?? "")) },
        { id: "s1", sep: true },
        { id: "pin", label: app === "explorer" || app === "outlook" || app === "excel" || app === "word" || app === "teams" || app === "edge" || app === "copilot" ? "Unpin from taskbar" : "Pin to taskbar", icon: "pin", run: () => ctl.info("pinStart") },
        ...(mine.length ? [{ id: "close", label: mine.length > 1 ? "Close all windows" : "Close window", run: () => mine.forEach((w) => ctl.closeWin(w.id)) }] : []),
      ],
    });
  };

  const tbb = (sim: string, label: string, app: AppKind, key: string | undefined, glyph: ReactNode) => (
    <button
      key={sim}
      className="w11-tbb"
      data-sim={sim}
      title={label}
      aria-label={label}
      data-running={running(app, key)}
      data-active={active(app, key)}
      onClick={() => ctl.taskbarClick(app, key)}
      onContextMenu={(e) => appMenu(app, key, e)}
    >
      {glyph}
    </button>
  );

  return (
    <div
      className="w11-taskbar"
      data-sim="taskbar"
      onPointerDown={(e) => e.stopPropagation()}
      onContextMenu={(e) => {
        e.preventDefault();
        const p = toDesign(e.clientX, e.clientY);
        ctl.openMenu({ name: "taskbar", x: p.x, y: p.y - 40, dropdown: true, items: [{ id: "tbsettings", label: "Taskbar settings", icon: "display", run: () => ctl.info("personalise") }] });
      }}
    >
      <div className="w11-tb-left">
        <button className="w11-tb-weather" data-sim="taskbar.widgets" data-open={s.flyout === "widgets"} onClick={() => ctl.setFlyout("widgets")} aria-label="Widgets">
          <AppGlyph app="weather" size={28} />
          <span>
            9°C
            <small>Partly cloudy</small>
          </span>
        </button>
      </div>
      <div className="w11-tb-centre">
        <button className="w11-tbb" data-sim="taskbar.start" title="Start" aria-label="Start" data-open={s.start.open} onClick={() => ctl.toggleStart()}>
          <StartGlyph size={24} />
        </button>
        <button
          className="w11-tb-search"
          data-sim="taskbar.search"
          onClick={() => {
            ctl.toggleStart(true);
          }}
        >
          {Ico.search(16)}
          Search
        </button>
        <button className="w11-tbb" data-sim="taskbar.taskview" title="Task View" aria-label="Task View" data-open={s.flyout === "taskview"} onClick={() => ctl.setFlyout("taskview")}>
          <TaskViewGlyph size={24} />
        </button>
        {tbb("taskbar.explorer", "File Explorer", "explorer", undefined, <ExplorerGlyph size={24} />)}
        {tbb("taskbar.edge", "Microsoft Edge", "edge", undefined, <BrowserGlyph size={24} />)}
        {tbb(
          "taskbar.outlook",
          unread ? `Outlook - ${unread} unread` : "Outlook",
          "outlook",
          undefined,
          <span className="w11-tbb-glyph">
            <AppGlyph app="outlook" size={24} />
            {unread > 0 && (
              <span className="w11-badge" data-sim="taskbar.outlook.badge">
                {unread > 99 ? "99+" : unread}
              </span>
            )}
          </span>,
        )}
        {tbb("taskbar.word", "Word", "word", undefined, <AppGlyph app="word" size={24} />)}
        {tbb("taskbar.excel", "Excel", "excel", undefined, <AppGlyph app="excel" size={24} />)}
        {tbb(
          "taskbar.teams",
          tmUnread ? `Microsoft Teams - ${tmUnread} unread` : "Microsoft Teams",
          "teams",
          undefined,
          <span className="w11-tbb-glyph">
            <AppGlyph app="teams" size={24} />
            {tmUnread > 0 && (
              <span className="w11-badge" data-sim="taskbar.teams.badge">
                {tmUnread}
              </span>
            )}
          </span>,
        )}
        {tbb("taskbar.copilot", "Copilot", "copilot", undefined, <AppGlyph app="copilot" size={24} />)}
        {extra.map((x) => tbb(x.app === "notepad" ? "taskbar.notepad" : `taskbar.app.${x.key}`, x.app === "notepad" ? "Notepad" : APP_NAMES[x.key ?? ""], x.app, x.key, <AppGlyph app={x.app === "notepad" ? "notepad" : x.key ?? ""} size={24} />))}
      </div>
      <div className="w11-tb-right">
        <button className="w11-tray" data-sim="taskbar.tray.chevron" aria-label="Show hidden icons" data-open={s.flyout === "overflow"} onClick={() => ctl.setFlyout("overflow")}>
          {Ico.chevronUp(14)}
        </button>
        <button className="w11-tray" data-sim="taskbar.tray.status" aria-label="Network, volume and battery" data-open={s.flyout === "quick"} onClick={() => ctl.setFlyout("quick")}>
          {s.quick.wifi ? Ico.wifi(16) : Ico.airplane(16)}
          {s.quick.volume === 0 ? Ico.muted(16) : Ico.volume(16)}
          {Ico.battery(18)}
        </button>
        <button className="w11-tray w11-clock" data-sim="taskbar.clock" aria-label={`${time} ${date}`} data-open={s.flyout === "calendar"} onClick={() => ctl.setFlyout("calendar")}>
          <span>
            {time}
            <br />
            {date}
          </span>
        </button>
        <button className="w11-tray" data-sim="taskbar.bell" aria-label="Notifications" onClick={() => ctl.setFlyout("calendar")}>
          {Ico.bell(16)}
        </button>
      </div>
    </div>
  );
}

/* ---------- Start menu ---------- */

const ALL_APPS = Object.keys(APP_NAMES).sort((a, b) => APP_NAMES[a].localeCompare(APP_NAMES[b]));

export function StartMenu() {
  const { ctl, s, toDesign } = useSim();
  const [pop, setPop] = useState<null | "power" | "user">(null);
  if (!s.start.open) return null;
  const q = s.start.query.trim().toLowerCase();
  const open = (app: string) => {
    ctl.toggleStart(false);
    if (app === "explorer") ctl.openExplorer();
    else if (app === "notepad") ctl.openNotepad();
    else ctl.openApp(app);
  };
  const recent = recentFiles(s.fs, 6);

  const appResults = q ? ALL_APPS.filter((a) => APP_NAMES[a].toLowerCase().includes(q) || (a === "explorer" && "files folders".includes(q))) : [];
  const fileResults: FsNode[] = q
    ? Object.values(s.fs.nodes)
        .filter((n) => n.parent && n.parent !== "root" && n.parent !== "bin" && n.name.toLowerCase().includes(q) && !pathOf(s.fs, n.id).startsWith("Recycle Bin"))
        .slice(0, 6)
    : [];
  const first = appResults[0] ? { kind: "app" as const, id: appResults[0] } : fileResults[0] ? { kind: "file" as const, id: fileResults[0].id } : null;
  const openFirst = () => {
    if (!first) return;
    if (first.kind === "app") open(first.id);
    else {
      ctl.toggleStart(false);
      ctl.openItem(first.id);
    }
  };

  const appCtx = (app: string, e: RMouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const p = toDesign(e.clientX, e.clientY);
    ctl.openMenu({
      name: "start.app",
      x: p.x,
      y: p.y,
      dropdown: true,
      items: [
        { id: "open", label: "Open", icon: "open", run: () => open(app) },
        { id: "unpin", label: "Unpin from Start", icon: "pin", run: () => ctl.info("pinStart") },
      ],
    });
  };

  return (
    <div className="w11-start w11-acrylic" data-sim="start" onPointerDown={(e) => { e.stopPropagation(); if (pop) setPop(null); }} onContextMenu={(e) => e.preventDefault()}>
      <label className="w11-start-search">
        {Ico.search(16)}
        <input
          autoFocus
          data-sim="start.search"
          placeholder="Search for apps, settings and documents"
          value={s.start.query}
          onChange={(e) => ctl.startQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              openFirst();
            }
          }}
        />
      </label>

      {q ? (
        <div className="w11-results-best">
          <div style={{ overflow: "hidden" }}>
            {!first && <div className="w11-empty-note">No results for &ldquo;{s.start.query}&rdquo;. Check the spelling, or try a shorter word.</div>}
            {appResults.length > 0 && <h5>Apps</h5>}
            {appResults.slice(0, 5).map((a, i) => (
              <button key={a} className="w11-allapp" data-first={i === 0} data-sim={`start.result.${a}`} onClick={() => open(a)}>
                <AppGlyph app={a} size={24} />
                <span>
                  {APP_NAMES[a]}
                  <br />
                  <small style={{ color: "#5d5d5d" }}>App</small>
                </span>
              </button>
            ))}
            {fileResults.length > 0 && <h5 style={{ marginTop: 10 }}>Documents</h5>}
            {fileResults.map((n, i) => (
              <button
                key={n.id}
                className="w11-allapp"
                data-first={!appResults.length && i === 0}
                data-sim={`start.result.${n.name}`}
                onClick={() => {
                  ctl.toggleStart(false);
                  ctl.openItem(n.id);
                }}
              >
                <NodeGlyph node={n} size={24} />
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {n.name}
                  <br />
                  <small style={{ color: "#5d5d5d" }}>{pathOf(s.fs, n.parent ?? "")}</small>
                </span>
              </button>
            ))}
          </div>
          {first && (
            <div className="w11-results-card">
              {first.kind === "app" ? <AppGlyph app={first.id} size={64} /> : <NodeGlyph node={s.fs.nodes[first.id]} size={64} />}
              <b style={{ fontSize: 15, fontWeight: 600 }}>{first.kind === "app" ? APP_NAMES[first.id] : s.fs.nodes[first.id].name}</b>
              <span style={{ color: "#5d5d5d" }}>{first.kind === "app" ? "App" : "Document"}</span>
              <button className="w11-btn" data-sim="start.result.open" onClick={openFirst}>
                Open
              </button>
            </div>
          )}
        </div>
      ) : s.start.page === "all" || s.start.page === "recent" ? (
        <>
          <div className="w11-start-head">
            <span>{s.start.page === "all" ? "All apps" : "Recommended"}</span>
            <button className="w11-start-pill" data-sim="start.back" onClick={() => ctl.startPage("pinned")}>
              <span style={{ transform: "scaleX(-1)", display: "inline-flex" }}>{Ico.chevronRight(10)}</span>
              Back
            </button>
          </div>
          <div className="w11-allapps">
            {s.start.page === "all"
              ? ALL_APPS.map((a, i) => {
                  const letter = APP_NAMES[a][0].toUpperCase();
                  const showLetter = i === 0 || APP_NAMES[ALL_APPS[i - 1]][0].toUpperCase() !== letter;
                  return (
                    <div key={a}>
                      {showLetter && <h4>{letter}</h4>}
                      <button className="w11-allapp" data-sim={`start.app.${a}`} onClick={() => open(a)} onContextMenu={(e) => appCtx(a, e)}>
                        <AppGlyph app={a} size={24} />
                        {APP_NAMES[a]}
                      </button>
                    </div>
                  );
                })
              : recentFiles(s.fs, 10).map((n) => (
                  <button
                    key={n.id}
                    className="w11-allapp"
                    style={{ height: 48 }}
                    data-sim={`start.recommended.${n.name}`}
                    onClick={() => {
                      ctl.toggleStart(false);
                      ctl.openItem(n.id);
                    }}
                  >
                    <NodeGlyph node={n} size={28} />
                    <span>
                      {n.name}
                      <br />
                      <small style={{ color: "#5d5d5d" }}>{fmtDate(n.modified)}</small>
                    </span>
                  </button>
                ))}
          </div>
        </>
      ) : (
        <>
          <div className="w11-start-head">
            <span>Pinned</span>
            <button className="w11-start-pill" data-sim="start.all" onClick={() => ctl.startPage("all")}>
              All {Ico.chevronRight(10)}
            </button>
          </div>
          <div className="w11-pinned">
            {PINNED.map((a) => (
              <button key={a} className="w11-papp" data-sim={`start.app.${a}`} title={APP_NAMES[a]} onClick={() => open(a)} onContextMenu={(e) => appCtx(a, e)}>
                <AppGlyph app={a} size={32} />
                <span>{APP_NAMES[a]}</span>
              </button>
            ))}
          </div>
          <div className="w11-start-head" style={{ marginTop: 16 }}>
            <span>Recommended</span>
            <button className="w11-start-pill" data-sim="start.more" onClick={() => ctl.startPage("recent")}>
              More {Ico.chevronRight(10)}
            </button>
          </div>
          <div className="w11-rec">
            {recent.slice(0, 4).map((n) => (
              <button
                key={n.id}
                className="w11-rec-item"
                data-sim={`start.recommended.${n.name}`}
                onClick={() => {
                  ctl.toggleStart(false);
                  ctl.openItem(n.id);
                }}
              >
                <NodeGlyph node={n} size={32} />
                <div>
                  <b>{n.name}</b>
                  <small>{fmtDate(n.modified)}</small>
                </div>
              </button>
            ))}
          </div>
        </>
      )}

      <div className="w11-start-foot">
        <button className="w11-user" data-sim="start.user" onClick={() => setPop(pop === "user" ? null : "user")}>
          <Avatar size={32} />
          Jordan Miles
        </button>
        <button className="w11-powerbtn" data-sim="start.power" aria-label="Power" title="Power" data-open={pop === "power"} onClick={(e) => { e.stopPropagation(); setPop(pop === "power" ? null : "power"); }}>
          {Ico.power(18)}
        </button>
      </div>

      {pop === "power" && (
        <div className="w11-popmenu w11-acrylic" style={{ right: 40, bottom: 60, position: "absolute" }} data-sim="power" onPointerDown={(e) => e.stopPropagation()}>
          {(
            [
              ["lock", "Lock", Ico.lock(16)],
              ["sleep", "Sleep", Ico.sleep(16)],
              ["shutdown", "Shut down", Ico.power(16)],
              ["restart", "Restart", Ico.restart(16)],
            ] as const
          ).map(([id, label, icon]) => (
            <button
              key={id}
              className="w11-mi"
              data-sim={`power.${id}`}
              onClick={() => {
                setPop(null);
                ctl.power(id);
              }}
            >
              <span className="w11-mi-ico">{icon}</span>
              <span className="w11-mi-label">{label}</span>
            </button>
          ))}
        </div>
      )}
      {pop === "user" && (
        <div className="w11-popmenu w11-acrylic" style={{ left: 48, bottom: 60, position: "absolute", width: 300, padding: 16 }} data-sim="usermenu" onPointerDown={(e) => e.stopPropagation()}>
          <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 12 }}>
            <Avatar size={56} />
            <div>
              <b style={{ fontWeight: 600 }}>Jordan Miles</b>
              <div style={{ color: "#5d5d5d", fontSize: 12 }}>Office Administrator, Northfield Supplies</div>
            </div>
          </div>
          <button className="w11-mi" data-sim="usermenu.settings" onClick={() => { setPop(null); ctl.info("user"); }}>
            <span className="w11-mi-ico">{Ico.settingsLine(16)}</span>
            <span className="w11-mi-label">Change account settings</span>
          </button>
          <button className="w11-mi" data-sim="usermenu.lock" onClick={() => { setPop(null); ctl.power("lock"); }}>
            <span className="w11-mi-ico">{Ico.lock(16)}</span>
            <span className="w11-mi-label">Lock</span>
          </button>
          <button className="w11-mi" data-sim="usermenu.signout" onClick={() => { setPop(null); ctl.power("lock"); }}>
            <span className="w11-mi-ico">{Ico.signIn(16)}</span>
            <span className="w11-mi-label">Sign out</span>
          </button>
        </div>
      )}
    </div>
  );
}
