/* "Do it for me" on the Hopwell Couriers site: go to a page from the
 * favourite, fill in Book a collection part by part and book it, cancel a
 * booking in My bookings, and Book again on a new date. */

import type { PerformKit } from "../../outlook/perform";
import type { CourierService, ParcelSize } from "../../web/webState";
import type { EdgeState } from "../state";
import { COLLECT_FROM, DELIVER_TO, HW_BOOK, HW_BOOKINGS, HW_HOME, SERVICES, courierRoute, findAddress, serviceLabel, shortDate, sizeLabel } from "./courierData";

export const COURIER_ACTIONS = [
  "courierGo", //     "book" | "bookings" | "home"   (the Hopwell favourite, then the page)
  "courierBook", //   { collect: "Goods in", deliver: "Brightwater", parcels: 2, weightKg: 12, size: "medium", service: "nextDay", date: "2026-12-03", reference: "RMA 5561", submit?: boolean }
  "courierCancel", // "HW-ABC123"   (My bookings: Cancel, then Yes, cancel it)
  "courierAgain", //  { ref: "HW-ABC123", date: "2026-12-04", submit?: boolean }   (My bookings: Book again, pick the date, Book collection)
];

type A = Record<string, unknown>;

export async function performCourier(action: string, arg: unknown, k: PerformKit) {
  const { ctl, point, settle, sleep, st } = k;
  const ed = ctl.edge;
  const a = (arg && typeof arg === "object" ? arg : {}) as A;
  const str = typeof arg === "string" ? arg : "";
  const s = (key: string) => (typeof a[key] === "string" ? (a[key] as string) : "");
  const front = () => st().wm.wins.filter((w) => w.app === "edge").sort((p, q) => q.z - p.z)[0];
  const urlNow = (id: string) => {
    const e = st().apps[id] as EdgeState;
    const t = e.tabs[e.active];
    return t.history[t.index];
  };
  const edge = async () => {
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
  /** The site's page, from the favourite and then the site's own menu. */
  const page = async (id: string, which: "home" | "book" | "bookings") => {
    const r = courierRoute(urlNow(id));
    if (r && r.page === which && !r.again) return;
    if (!r) {
      await point("edge.fav.Hopwell Couriers", "Choosing Hopwell Couriers in the favourites");
      ed.navigate(id, HW_HOME);
      await settle();
    }
    if (which === "home") {
      if (courierRoute(urlNow(id))?.page !== "home") {
        await point("courier.home", "Going to Hopwell's home page");
        ed.navigate(id, HW_HOME);
        await settle();
      }
      return;
    }
    await point(which === "book" ? "courier.nav.book" : "courier.bookings", which === "book" ? "Choosing Book a collection" : "Choosing My bookings");
    ed.navigate(id, which === "book" ? HW_BOOK : HW_BOOKINGS);
    await settle();
  };
  const type = async (id: string, sim: string, field: "parcels" | "weight" | "reference", text: string, label: string) => {
    await point(sim, `Typing ${label}`);
    await sleep(250);
    ed.courier.setField(id, field, text);
    await sleep(200);
  };
  const pickDate = async (id: string, date: string) => {
    await point(`courier.date.${date}`, `Choosing ${shortDate(date)}`);
    ed.courier.setField(id, "date", date);
    await sleep(200);
  };
  const book = async (id: string) => {
    await point("courier.submit", "Choosing Book collection");
    ed.courier.submit(id);
    await settle();
  };

  switch (action) {
    case "courierGo": {
      const id = await edge();
      const which = (str || s("page") || "home") as "home" | "book" | "bookings";
      await page(id, which);
      break;
    }
    case "courierBook": {
      const id = await edge();
      await page(id, "book");
      const from = findAddress(COLLECT_FROM, s("collect"));
      const to = findAddress(DELIVER_TO, s("deliver"));
      if (!from || !to) throw new Error(`No address ${from ? s("deliver") : s("collect")}`);
      await point(`courier.collect.${from.label}`, `Collect from ${from.name}`);
      ed.courier.setField(id, "collect", from.label);
      await sleep(250);
      await point(`courier.deliver.${to.label}`, `Deliver to ${to.name}`);
      ed.courier.setField(id, "deliver", to.label);
      await sleep(250);
      await type(id, "courier.parcels", "parcels", String(a.parcels ?? 1), `${a.parcels ?? 1} parcels`);
      await type(id, "courier.weight", "weight", String(a.weightKg ?? ""), `${a.weightKg} kg each`);
      const size = (s("size") || "medium") as ParcelSize;
      await point(`courier.size.${size}`, `Choosing ${sizeLabel(size)}`);
      ed.courier.setField(id, "size", size);
      await sleep(250);
      const service = s("service") as CourierService;
      if (!SERVICES.some((x) => x.k === service)) throw new Error(`No service ${service}`);
      await point(`courier.service.${service}`, `Choosing ${serviceLabel(service)}`);
      ed.courier.setField(id, "service", service);
      await sleep(250);
      await pickDate(id, s("date"));
      await type(id, "courier.reference", "reference", s("reference"), `the reference ${s("reference")}`);
      if (a.submit !== false) await book(id);
      break;
    }
    case "courierCancel": {
      const id = await edge();
      const ref = str || s("ref");
      await page(id, "bookings");
      await point(`courier.cancel.${ref}`, `Choosing Cancel on ${ref}`);
      ed.courier.askCancel(id, ref);
      await settle();
      await point("courier.cancelYes", "Choosing Yes, cancel it");
      ed.courier.cancel(id, ref);
      await settle();
      break;
    }
    case "courierAgain": {
      const id = await edge();
      const ref = s("ref");
      await page(id, "bookings");
      await point(`courier.again.${ref}`, `Choosing Book again on ${ref}`);
      ed.courier.again(id, ref);
      await settle();
      await pickDate(id, s("date"));
      if (a.submit !== false) await book(id);
      break;
    }
  }
}
