/* "Do it for me" for the Share box and Manage access (ShareBox.tsx): the
 * pretend pointer goes to each real control, types a name a letter at a
 * time, picks the person from the list, sets the role and presses Send. The
 * box must already be open (File Explorer's Share, or SharePoint's). */

import { DIRECTORY, ROLE_LABEL, sharingOf, type LinkScope, type Role } from "./cloud";
import { getNode } from "./fs";
import type { PerformKit } from "./outlook/perform";

export const SHARE_ACTIONS = new Set([
  "sharePeople", //     { people: [{ type: "Emma", name: "Emma Clarke" }], role: "view", message?, send?: true }
  "shareAccess", //     no argument (the ... menu, then Manage access)
  "shareDeleteLink", // { scope: "org", role: "edit" }   (in Manage access: the link's ... menu, Delete link)
  "shareRemove", //     "Kai Morgan"   (in Manage access: the role beside the name, Remove access)
  "shareRole", //       { name, role }   (in Manage access: the role beside the name)
  "shareBack", //       no argument
  "shareClose", //      no argument
]);

type A = Record<string, unknown>;

export async function performShare(action: string, arg: unknown, k: PerformKit) {
  const { ctl, point, settle, sleep, st } = k;
  const c = ctl.cloud;
  const a = (arg && typeof arg === "object" ? arg : {}) as A;
  const str = typeof arg === "string" ? arg : "";
  const box = () => {
    const b = st().shareBox;
    if (!b) throw new Error("The Share box is not open");
    return b;
  };
  const addressOf = (name: string) => {
    const p = DIRECTORY.find((x) => x.name === name);
    if (!p) throw new Error(`Nobody called ${name}`);
    return p.address;
  };

  switch (action) {
    case "sharePeople": {
      box();
      const people = (Array.isArray(a.people) ? a.people : []) as { type: string; name: string }[];
      for (const p of people) {
        await point("share.input", `Typing ${p.type}`);
        let q = "";
        for (const ch of p.type) {
          q += ch;
          c.setQuery(q);
          await sleep(70);
        }
        await settle();
        await point(`share.suggest.${p.name}`, `Choosing ${p.name}`);
        c.pickPerson(addressOf(p.name));
        await settle();
      }
      const role = (a.role as Role) ?? "edit";
      if (box().role !== role) {
        await point("share.add.role", "Opening the role list");
        c.setMenu("addRole");
        await settle();
        await point(`share.add.role.${role}`, `Choosing ${ROLE_LABEL[role]}`);
        c.setRole(role);
        await settle();
      }
      if (typeof a.message === "string" && a.message) {
        await point("share.message", "Typing a message");
        let m = "";
        for (const ch of a.message) {
          m += ch;
          c.setMessage(m);
          await sleep(25);
        }
      }
      if (a.send !== false) {
        await point("share.send", "Choosing Send");
        c.send();
      }
      break;
    }
    case "shareAccess": {
      box();
      await point("share.more", "Opening the ... menu");
      c.setMenu("linkRole");
      await settle();
      await point("share.manageAccess", "Choosing Manage access");
      c.openAccess();
      break;
    }
    case "shareDeleteLink": {
      const b = box();
      if (b.view !== "access") {
        await performShare("shareAccess", undefined, k);
        await settle();
      }
      const scope = (a.scope as LinkScope) ?? "org";
      const role = (a.role as "edit" | "view") ?? "edit";
      const l = sharingOf(getNode(st().fs, b.nodeId)).links.find((x) => x.scope === scope && x.role === role);
      if (!l) throw new Error("No such link");
      await point(`share.link.${scope}.${role}.menu`, "Opening the link's menu");
      c.setMenu(`link:${l.id}`);
      await settle();
      await point("share.link.delete", "Choosing Delete link");
      c.deleteLink(l.id);
      break;
    }
    case "shareRemove":
    case "shareRole": {
      const b = box();
      if (b.view !== "access") {
        await performShare("shareAccess", undefined, k);
        await settle();
      }
      const name = str || (a.name as string);
      const address = addressOf(name);
      await point(`share.person.${name}.role`, `Opening ${name}'s role`);
      c.setMenu(`grant:${address}`);
      await settle();
      if (action === "shareRemove") {
        await point(`share.person.${name}.role.remove`, "Choosing Remove access");
        c.removeAccess(address);
      } else {
        const role = a.role as Role;
        await point(`share.person.${name}.role.${role}`, `Choosing ${ROLE_LABEL[role]}`);
        c.setGrantRole(address, role);
      }
      break;
    }
    case "shareBack":
      await point("share.back", "Going back");
      c.back();
      break;
    case "shareClose":
      await point(st().shareBox?.view === "access" ? "share.close" : "share.done", "Closing the Share box");
      c.closeShare();
      break;
  }
  await sleep(300);
}
