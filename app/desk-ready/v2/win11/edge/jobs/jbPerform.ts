/* "Do it for me" on Roleways (the jobs site) and Fernley Recruitment (the
 * agency's tests): search and filter, open an advert, apply with a file
 * from Documents and a covering message, report an advert, fill in the
 * profile, take the typing test (typed for you, and the result says so),
 * and start the Excel test. */

import { findByPath } from "../../fs";
import type { PerformKit } from "../../outlook/perform";
import type { EdgeState } from "../state";
import { FR_EXCEL, FR_TESTS, FR_TYPING, PASSAGE, RW_HOME, RW_PROFILE, agencyRoute, jobUrl, jobsRoute, type JobType } from "./jobsData";

export const JOBS_ACTIONS = [
  "jobsGo", //       "home" | "profile" | "tests" | "typing" | "excel"   (the favourite, then the page)
  "jobsSearch", //   { what: "admin", where: "Leicester" }
  "jobsFilter", //   { jobType?: "Full-time", miles?: 10 }
  "jobsOpen", //     "marlowe-office-admin"   (clicks it in the results, or goes to it)
  "jobsApply", //    { job, file: "Documents/Jordan Miles CV.pdf", message, submit?: boolean }
  "jobsReport", //   { job, reasons: ["pay", "offsite", "tooGood"] }
  "jobsProfile", //  { headline, summary }
  "typingTest", //   { text?: string }   (types the passage, then Finish)
  "excelTestStart", // no argument   (Fernley's Excel test page, Start)
];

type A = Record<string, unknown>;

export async function performJobs(action: string, arg: unknown, k: PerformKit) {
  const { ctl, point, settle, sleep, st } = k;
  const ed = ctl.edge;
  const jb = ed.jobs;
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
  const go = async (id: string, where: string) => {
    if (where === "home" || where === "profile") {
      const r = jobsRoute(urlNow(id));
      if (r?.page === where) return;
      if (!r) {
        await point("edge.fav.Roleways", "Choosing Roleways in the favourites");
        ed.navigate(id, RW_HOME);
        await settle();
      }
      if (where === "profile") {
        await point("jobs.nav.profile", "Choosing Your profile");
        ed.navigate(id, RW_PROFILE);
        await settle();
      } else if (jobsRoute(urlNow(id))?.page !== "home") {
        await point("jobs.nav.find", "Choosing Find jobs");
        ed.navigate(id, RW_HOME);
        await settle();
      }
      return;
    }
    const page = agencyRoute(urlNow(id));
    if (page === where) return;
    if (!page) {
      await point("edge.fav.Fernley tests", "Choosing Fernley tests in the favourites");
      ed.navigate(id, FR_TESTS);
      await settle();
    }
    if (where === "typing" || where === "excel") {
      await point(where === "typing" ? "agency.typing" : "agency.excel", where === "typing" ? "Choosing Typing test" : "Choosing Excel test");
      ed.navigate(id, where === "typing" ? FR_TYPING : FR_EXCEL);
      await settle();
    }
  };
  const typeInto = async (id: string, sim: string, field: "what" | "where" | "message" | "headline" | "summary", text: string, label: string) => {
    await point(sim, label);
    let typed = "";
    const step = text.length > 80 ? 3 : 1;
    for (let i = 0; i < text.length; i += step) {
      typed = text.slice(0, i + step);
      jb.setField(id, field, typed);
      await sleep(text.length > 80 ? 30 : 45);
    }
    jb.setField(id, field, text);
    await sleep(150);
  };

  switch (action) {
    case "jobsGo": {
      const id = await edge();
      await go(id, str || s("page") || "home");
      break;
    }
    case "jobsSearch": {
      const id = await edge();
      await go(id, "home");
      await typeInto(id, "jobs.what", "what", s("what"), `Typing ${s("what")}`);
      await typeInto(id, "jobs.where", "where", s("where"), `Typing ${s("where")}`);
      await point("jobs.find", "Choosing Find jobs");
      jb.find(id);
      await settle();
      break;
    }
    case "jobsFilter": {
      const id = await edge();
      if (typeof a.jobType === "string") {
        await point(`jobs.type.${a.jobType || "Any"}`, `Choosing ${a.jobType || "Any"}`);
        jb.filter(id, { jobType: a.jobType as JobType | "" });
        await settle();
      }
      if (typeof a.miles === "number") {
        await point(`jobs.miles.${a.miles}`, `Choosing Within ${a.miles} miles`);
        jb.filter(id, { miles: a.miles });
        await settle();
      }
      break;
    }
    case "jobsOpen": {
      const id = await edge();
      const job = str || s("job");
      const r = jobsRoute(urlNow(id));
      if (r?.page === "job" && r.job === job) break;
      if (r?.page === "results") await point(`jobs.result.${job}`, "Opening the advert");
      jb.open(id, job);
      await settle();
      break;
    }
    case "jobsApply": {
      const id = await edge();
      const job = s("job");
      const r = jobsRoute(urlNow(id));
      if (!(r?.page === "apply" && r.job === job)) {
        if (!(r?.page === "job" && r.job === job)) {
          if (r?.page === "results") await point(`jobs.result.${job}`, "Opening the advert");
          jb.open(id, job);
          await settle();
        }
        await point("jobs.apply", "Choosing Apply now");
        ed.navigate(id, jobUrl(job).replace("/job/", "/apply/"));
        await settle();
      }
      const path = s("file");
      const parts = path.split("/");
      const name = parts.pop() ?? "";
      await point("jobs.choose", "Choosing Choose file");
      ed.chooseFile(id);
      await settle();
      const top = findByPath(st().fs, parts[0]);
      await point(`saveas.nav.${parts[0]}`, `Opening ${parts[0]}`);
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
      await typeInto(id, "jobs.message", "message", s("message"), "Typing the covering message");
      if (a.submit !== false) {
        await point("jobs.send", "Choosing Send application");
        jb.apply(id);
        await settle();
      }
      break;
    }
    case "jobsReport": {
      const id = await edge();
      const job = s("job");
      const r = jobsRoute(urlNow(id));
      if (!(r?.page === "report" && r.job === job)) {
        if (!(r?.page === "job" && r.job === job)) {
          jb.open(id, job);
          await settle();
        }
        await point("jobs.report", "Choosing Report this job");
        ed.navigate(id, jobUrl(job).replace("/job/", "/report/"));
        await settle();
      }
      const reasons = Array.isArray(a.reasons) ? (a.reasons as string[]) : ["pay"];
      const have = jb.view(id)?.reasons ?? [];
      for (const x of reasons) {
        if (have.includes(x)) continue;
        await point(`jobs.reason.${x}`, "Ticking a reason");
        jb.toggleReason(id, x);
        await sleep(200);
      }
      await point("jobs.sendReport", "Choosing Send report");
      jb.report(id);
      await settle();
      break;
    }
    case "jobsProfile": {
      const id = await edge();
      await go(id, "profile");
      await typeInto(id, "jobs.headline", "headline", s("headline"), "Typing the headline");
      await typeInto(id, "jobs.summary", "summary", s("summary"), "Typing the summary");
      await point("jobs.saveProfile", "Choosing Save profile");
      jb.saveProfile(id);
      await settle();
      break;
    }
    case "typingTest": {
      const id = await edge();
      await go(id, "typing");
      if (st().web.jobs?.typing) {
        await point("agency.retry", "Choosing Try again");
        jb.retryTyping(id);
        await settle();
      }
      const text = s("text") || PASSAGE;
      await point("agency.typeBox", "Typing the passage for you");
      for (let i = 1; i <= text.length; i += 2) {
        jb.typeTest(id, text.slice(0, i + 1), true);
        await sleep(55);
      }
      jb.typeTest(id, text, true);
      await point("agency.finish", "Choosing Finish");
      jb.finishTyping(id);
      await settle();
      break;
    }
    case "excelTestStart": {
      const id = await edge();
      await go(id, "excel");
      await point("agency.startExcel", "Choosing Start the Excel test");
      jb.startExcel();
      await settle();
      break;
    }
  }
}
