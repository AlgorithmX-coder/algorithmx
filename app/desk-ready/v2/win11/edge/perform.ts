/* "Do it for me" for Microsoft Edge: open it, go to an address, and upload
 * a file on the HR site through the Windows Open box. */

import { findByPath } from "../fs";
import type { PerformKit } from "../outlook/perform";
import { HR_HOLIDAY, normaliseUrl, pageTitle } from "./edgeController";
import { LIB_PATH, LIB_URL, OD_URL, ONEDRIVE_ROOT, SITE_NAME, webUrlFor } from "../cloud";
import type { EdgeState } from "./state";
import { COURIER_ACTIONS, performCourier } from "./courier/coPerform";

export const EDGE_ACTIONS = new Set([
  "openEdge", //       no argument (the taskbar button)
  "edgeGo", //         "https://hr.northfieldsupplies.example/holiday" | { url, via?: "fav" | "type" }
  "uploadFile", //     "Documents/Holiday request Jordan Miles.pdf" | { path, note?, submit?: boolean }   (on the HR holiday page)
  "submitUpload", //   no argument
  "webGo", //          { place: "library" | "onedrive", folder?: "Stock" }   (the favourite, then the folder)
  "webSelect", //      "Price list.xlsx"   (ticks it in the list)
  "webCmd", //         "share" | "copyLink" | "access" | "versions" | "open" | "delete"   (on the ticked file)
  "versionView", //    2   (Version history: the version's ... menu, View)
  "versionRestore", // 2   (its ... menu, Restore)
  ...COURIER_ACTIONS, // the Hopwell Couriers site: see courier/coPerform.ts
  "edgeMoveTab", //    "PO 3312"   (right-click the tab whose title has it > Move tab to new window)
]);

type A = Record<string, unknown>;

export async function performEdge(action: string, arg: unknown, k: PerformKit) {
  if (COURIER_ACTIONS.includes(action)) return performCourier(action, arg, k);
  const { ctl, point, settle, sleep, st } = k;
  const ed = ctl.edge;
  const a = (arg && typeof arg === "object" ? arg : {}) as A;
  const str = typeof arg === "string" ? arg : "";
  const s = (key: string) => (typeof a[key] === "string" ? (a[key] as string) : "");
  const front = () => st().wm.wins.filter((w) => w.app === "edge").sort((p, q) => q.z - p.z)[0];
  const e = (id: string) => st().apps[id] as EdgeState;
  const ensure = async () => {
    let w = front();
    if (!w) {
      await point("taskbar.edge", "Opening Microsoft Edge");
      ed.open();
      await settle();
      w = front();
    } else if (w.minimised || st().wm.focus !== w.id) {
      await point("taskbar.edge", "Bringing Edge to the front");
      ctl.focusWin(w.id);
      await settle();
    }
    return w!.id;
  };
  const urlNow = (id: string) => {
    const x = e(id);
    const t = x.tabs[x.active];
    return t.history[t.index];
  };
  const go = async (id: string, url: string) => {
    const target = normaliseUrl(url);
    if (urlNow(id) === target) return;
    await point("edge.address", "Clicking the address bar");
    await sleep(200);
    ed.setTyping(id, "");
    await point("edge.address", `Typing ${target.replace(/^https:\/\//, "")}`);
    await sleep(500);
    ed.navigate(id, target);
    await settle();
  };

  switch (action) {
    case "edgeMoveTab": {
      const match = (str || s("match")).toLowerCase();
      const w = st().wm.wins.filter((x) => x.app === "edge" && (e(x.id).tabs.length > 1)).find((x) => e(x.id).tabs.some((t) => pageTitle(t.history[t.index]).toLowerCase().includes(match)));
      if (!w) throw new Error(`No tab with ${match} to move`);
      const i = e(w.id).tabs.findIndex((t) => pageTitle(t.history[t.index]).toLowerCase().includes(match));
      if (st().wm.focus !== w.id) {
        ctl.focusWin(w.id);
        await settle();
      }
      await point(`edge.tab.${i}`, "Right-clicking the tab");
      await sleep(300);
      await point(`edge.tab.${i}`, "Choosing Move tab to new window");
      ed.moveTabToNewWindow(w.id, i);
      await settle();
      break;
    }
    case "openEdge":
      await ensure();
      break;
    case "edgeGo": {
      const id = await ensure();
      await go(id, str || s("url"));
      break;
    }
    case "uploadFile": {
      const id = await ensure();
      if (urlNow(id) !== HR_HOLIDAY) {
        if (s("via") !== "type") {
          await point("edge.fav.Holiday upload", "Choosing Holiday upload in the favourites");
          ed.navigate(id, HR_HOLIDAY);
          await settle();
        } else await go(id, HR_HOLIDAY);
      }
      const path = str || s("path");
      await point("edge.upload.choose", "Choosing Choose file");
      ed.chooseFile(id);
      await settle();
      const parts = path.split("/");
      const name = parts.pop() ?? "";
      await point(`saveas.nav.${parts[0]}`, `Opening ${parts[0]}`);
      const top = findByPath(st().fs, parts[0]);
      if (top) ctl.fdNavigate(top.id);
      await settle();
      for (let i = 1; i < parts.length; i++) {
        await point(`saveas.item.${parts[i]}`, `Opening ${parts[i]}`);
        const n = findByPath(st().fs, parts.slice(0, i + 1).join("/"));
        if (n) ctl.fdNavigate(n.id);
        await settle();
      }
      await point(`saveas.item.${name}`, `Choosing ${name}`);
      ctl.fdSetName(name);
      await sleep(300);
      await point("saveas.save", "Choosing Open");
      ctl.fdCommit(false);
      await settle();
      if (s("note")) {
        await point("edge.upload.note", "Typing a note");
        ed.setNote(id, s("note"));
      }
      if (a.submit !== false) {
        await point("edge.upload.submit", "Choosing Submit");
        ed.submit(id);
      }
      break;
    }
    case "webGo": {
      const id = await ensure();
      const od = s("place") === "onedrive";
      const root = od ? OD_URL : LIB_URL;
      await point(`edge.fav.${od ? "OneDrive" : SITE_NAME}`, `Choosing ${od ? "OneDrive" : SITE_NAME} in the favourites`);
      ed.navigate(id, root);
      await settle();
      const folder = s("folder");
      if (folder) {
        await point(`web.open.${folder}`, `Opening ${folder}`);
        const n = findByPath(st().fs, `${od ? ONEDRIVE_ROOT : LIB_PATH}/${folder}`);
        const u = n ? webUrlFor(st().fs, n.id) : null;
        if (u) ed.navigate(id, u);
        await settle();
      }
      break;
    }
    case "webSelect": {
      const id = await ensure();
      const name = str || s("name");
      const folder = ed.webFolder(id);
      const n = folder ? Object.values(st().fs.nodes).find((x) => x.parent === folder.id && x.name === name) : undefined;
      if (!n) throw new Error(`No ${name} here`);
      await point(`web.check.${name}`, `Ticking ${name}`);
      const t = e(id).tabs[e(id).active];
      if ((t.web?.sel ?? null) !== n.id) ed.webSelect(id, n.id);
      await settle();
      break;
    }
    case "webCmd": {
      const id = await ensure();
      const cmd = str || s("cmd");
      const t = e(id).tabs[e(id).active];
      const sel = t.web?.sel;
      if (!sel) throw new Error("Nothing ticked");
      const label: Record<string, string> = { share: "Share", copyLink: "Copy link", access: "Manage access", versions: "Version history", open: "Open", delete: "Delete" };
      await point(`web.cmd.${cmd}`, `Choosing ${label[cmd] ?? cmd}`);
      if (cmd === "share") ctl.cloud.openShare(sel, "edge");
      else if (cmd === "copyLink") {
        ctl.cloud.openShare(sel, "edge");
        ctl.cloud.copyLink();
      } else if (cmd === "access") {
        ctl.cloud.openShare(sel, "edge");
        ctl.cloud.openAccess();
      } else if (cmd === "versions") ctl.cloud.openVersions(sel, "edge");
      else if (cmd === "open") ctl.openItem(sel);
      else if (cmd === "delete") ed.webDelete(id, sel);
      await settle();
      break;
    }
    case "versionView":
    case "versionRestore": {
      const no = Number(arg ?? a.no);
      await point(`versions.more.${no}`, `Opening version ${no}'s menu`);
      ctl.cloud.versionsMenu(no);
      await settle();
      if (action === "versionView") {
        await point(`versions.viewItem.${no}`, "Choosing View");
        ctl.cloud.viewVersion(no);
      } else {
        await point(`versions.restore.${no}`, "Choosing Restore");
        ctl.cloud.restoreVersion(no);
      }
      await settle();
      break;
    }
    case "submitUpload": {
      const id = await ensure();
      await point("edge.upload.submit", "Choosing Submit");
      ed.submit(id);
      break;
    }
  }
}
