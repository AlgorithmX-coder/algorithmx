/* "Do it for me" for signing in: close a tab in Edge, sign in to Northfield
 * HR, change the password there, and answer a sign-in request on the
 * phone. Every event these cause carries auto: true. */

import type { PerformKit } from "../../outlook/perform";
import type { EdgeState } from "../state";
import { HR_SIGNIN, isHrSignIn } from "./secureData";
import { pageTitle } from "../edgeController";

export const SECURE_ACTIONS = [
  "edgeCloseTab", //    "Sign in" (the tab whose title or address has it) | { match }
  "hrSignIn", //        { password, submit?: false }   (Northfield HR's sign-in page: type the password, Sign in)
  "hrChangePassword", // { current, next }   (the Change password form: all three boxes, Change password, then Sign in)
  "phoneAnswer", //     { answer: "yes" | "no", number?: "auto" | "47" }   (the request on the phone)
  "waitPrompt", //      { timeout? }   (until a sign-in request shows on the phone)
  "hrUsePassword", //   { password }   (the account takes this password; no pointer, no event)
];

type A = Record<string, unknown>;

export async function performSecure(action: string, arg: unknown, k: PerformKit) {
  const { ctl, point, settle, sleep, st } = k;
  const ed = ctl.edge;
  const sc = ed.secure;
  const a = (arg && typeof arg === "object" ? arg : {}) as A;
  const str = typeof arg === "string" ? arg : "";
  const s = (key: string) => (typeof a[key] === "string" ? (a[key] as string) : "");
  const front = () => st().wm.wins.filter((w) => w.app === "edge").sort((p, q) => q.z - p.z)[0];
  const e = (id: string) => st().apps[id] as EdgeState;
  const urlNow = (id: string) => {
    const x = e(id);
    const t = x.tabs[x.active];
    return t.history[t.index];
  };
  const typeInto = async (sim: string, label: string, text: string, put: (x: string) => void) => {
    await point(sim, label);
    let x = "";
    for (const ch of text) {
      x += ch;
      put(x);
      await sleep(35);
    }
  };
  const edge = async () => {
    let w = front();
    if (!w) {
      await point("taskbar.edge", "Opening Microsoft Edge");
      ed.open(HR_SIGNIN);
      await settle();
      w = front();
    } else if (w.minimised || st().wm.focus !== w.id) {
      await point("taskbar.edge", "Bringing Edge to the front");
      ctl.focusWin(w.id);
      await settle();
    }
    return w!.id;
  };
  const toSignIn = async (id: string) => {
    if (isHrSignIn(urlNow(id))) return;
    await point("edge.address", "Typing the HR site's address");
    await sleep(400);
    ed.navigate(id, HR_SIGNIN);
    await settle();
  };

  switch (action) {
    case "edgeCloseTab": {
      const match = (str || s("match")).toLowerCase();
      for (const w of st().wm.wins.filter((x) => x.app === "edge")) {
        const i = e(w.id).tabs.findIndex((t) => {
          const u = t.history[t.index];
          return u.toLowerCase().includes(match) || pageTitle(u).toLowerCase().includes(match);
        });
        if (i < 0) continue;
        if (st().wm.focus !== w.id) {
          ctl.focusWin(w.id);
          await settle();
        }
        await point(`edge.tabClose.${i}`, "Closing the tab");
        ed.closeTab(w.id, i);
        await settle();
        return;
      }
      throw new Error(`No tab like ${match}`);
    }
    case "hrSignIn": {
      const id = await edge();
      await toSignIn(id);
      const x = sc.signin(id);
      if (x && x.stage === "again") {
        await point("hr.signin.again", "Choosing Sign in");
        sc.backToSignIn(id);
        await settle();
      }
      await typeInto("hr.signin.password", "Typing the password", s("password"), (v) => sc.setField(id, "password", v));
      if (a.submit === false) return;
      await point("hr.signin.submit", "Choosing Sign in");
      sc.submitPassword(id);
      await settle();
      return;
    }
    case "hrChangePassword": {
      const id = await edge();
      await toSignIn(id);
      if (sc.signin(id)?.stage === "password") {
        await point("hr.signin.changeLink", "Choosing Change your password");
        sc.startChange(id);
        await settle();
      }
      await typeInto("hr.change.current", "Typing the current password", s("current"), (v) => sc.setField(id, "current", v));
      await typeInto("hr.change.next", "Typing the new password", s("next"), (v) => sc.setField(id, "next", v));
      await typeInto("hr.change.confirm", "Typing it again", s("next"), (v) => sc.setField(id, "confirm", v));
      await point("hr.change.submit", "Choosing Change password");
      sc.submitChange(id);
      await settle();
      return;
    }
    case "hrUsePassword": {
      sc.usePassword(s("password") || str);
      return;
    }
    case "waitPrompt": {
      const end = Date.now() + (typeof a.timeout === "number" ? a.timeout : 20_000);
      while (!sc.waiting() && Date.now() < end) await sleep(250);
      if (!sc.waiting()) throw new Error("No sign-in request came.");
      return;
    }
    case "phoneAnswer": {
      const end = Date.now() + 20_000;
      while (!sc.waiting() && Date.now() < end) await sleep(250);
      const p = sc.waiting();
      if (!p) throw new Error("No sign-in request on the phone.");
      /* the learner may have made the phone smaller: open it first */
      const tab = k.find("phone.expand");
      if (tab) {
        await point("phone.expand", "Opening your phone");
        tab.click();
        await settle();
      }
      if (s("answer") === "no") {
        await point("phone.deny", "Choosing No, it's not me");
        sc.answer(p.id, "no", "");
        await settle();
        return;
      }
      const n = s("number") && s("number") !== "auto" ? s("number") : String(p.number);
      await typeInto("phone.number", `Typing ${n}, the number on the screen`, n, (v) => sc.setTyped(p.id, v));
      await point("phone.approve", "Choosing Yes");
      sc.answer(p.id, "yes", n);
      await settle();
      return;
    }
  }
}
