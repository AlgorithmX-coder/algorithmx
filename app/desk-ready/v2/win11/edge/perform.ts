/* "Do it for me" for Microsoft Edge: open it, go to an address, and upload
 * a file on the HR site through the Windows Open box. */

import { findByPath } from "../fs";
import type { PerformKit } from "../outlook/perform";
import { HR_HOLIDAY, normaliseUrl } from "./edgeController";
import type { EdgeState } from "./state";

export const EDGE_ACTIONS = new Set([
  "openEdge", //       no argument (the taskbar button)
  "edgeGo", //         "https://hr.northfieldsupplies.example/holiday" | { url, via?: "fav" | "type" }
  "uploadFile", //     "Documents/Holiday request Jordan Miles.pdf" | { path, note?, submit?: boolean }   (on the HR holiday page)
  "submitUpload", //   no argument
]);

type A = Record<string, unknown>;

export async function performEdge(action: string, arg: unknown, k: PerformKit) {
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
    case "submitUpload": {
      const id = await ensure();
      await point("edge.upload.submit", "Choosing Submit");
      ed.submit(id);
      break;
    }
  }
}
