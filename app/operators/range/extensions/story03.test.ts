import { describe, expect, it } from "vitest";
import { EXTENSIONS } from "./index";
import { probeAnswer, probeOptions, probeStart } from "./marking";
import { stageRecap } from "./recap";
import type { ExtensionPart } from "./types";

/* The Module 3 extension's story holds together (standard, rules 1 to 6):
 * every fact a part relies on is on screen when it is needed (the response,
 * the replies), the replies agree with each other, and the finding and the
 * reflection say nothing the job did not show. */

const ext = EXTENSIONS[3];
const email = ext.source?.body ?? "";
const parts = ext.stages.flatMap((s) => s.parts);
function part<K extends ExtensionPart["kind"]>(kind: K, id: string): Extract<ExtensionPart, { kind: K }> {
  const p = parts.find((x) => x.id === id);
  if (!p || p.kind !== kind) throw new Error(`no ${kind} ${id}`);
  return p as Extract<ExtensionPart, { kind: K }>;
}
const response = part("log", "response");
const paths = part("probe", "paths");
const order = part("probe", "order");
const finding = part("compose", "finding");
const right = (slot: number) => finding.slots[slot].options.find((o) => o.correct)?.text ?? "";
const replyTo = (p: typeof paths, values: Record<string, string>) => {
  const i = probeAnswer(p, values);
  return i >= 0 ? p.replies[i] : undefined;
};

describe("the scope in Megan's email", () => {
  it("contains every rule the job leans on", () => {
    for (const rule of ["staging.fernwaybikes.range", "follow any path you find", "test account tester01", "placing test orders", "Stay off the live shop", "other customers' accounts", "list any you place"]) {
      expect(email).toContain(rule);
    }
  });
  it("names the same staging host as every request", () => {
    expect(paths.host).toBe("staging.fernwaybikes.range");
    expect(order.host).toBe("staging.fernwaybikes.range");
    expect(response.file).toContain("staging.fernwaybikes.range");
  });
});

describe("the home page response", () => {
  const leaks = response.lines.filter((l) => l.rule);
  it("leaks two versions, one path and one secret, and every leak has a clue", () => {
    expect(leaks.map((l) => l.rule)).toEqual(["Software version", "Software version", "Hidden path", "Secret"]);
    for (const l of leaks) expect(l.clue, l.text).toBeTruthy();
  });
  it("is what the finding quotes", () => {
    const text = right(0);
    for (const v of ["nginx/1.18.0", "Express 4.17.1", "/stock-admin"]) {
      expect(text).toContain(v);
      expect(leaks.some((l) => l.text.includes(v))).toBe(true);
    }
    expect(leaks.find((l) => l.rule === "Secret")?.text).toMatch(/stockKey/);
  });
  it("numbers its lines in order", () => {
    expect(response.lines.map((l) => l.time)).toEqual(response.lines.map((_, i) => String(i + 1).padStart(2, "0")));
  });
});

describe("the paths robots.txt names", () => {
  const robots = replyTo(paths, { path: "/robots.txt" });
  const named = (robots?.lines ?? []).filter((l) => l.startsWith("Disallow: ")).map((l) => l.slice("Disallow: ".length));
  it("are exactly the paths on offer, besides the home page and robots.txt itself", () => {
    expect(named).toEqual(paths.fields[0].options.filter((o) => o !== "/" && o !== "/robots.txt"));
  });
  it("are not on offer until robots.txt has been read", () => {
    const field = paths.fields[0];
    expect(probeOptions(field, [])).toEqual(["/", "/robots.txt"]);
    expect(probeOptions(field, [{ path: "/" }])).toEqual(["/", "/robots.txt"]);
    expect(probeOptions(field, [{ path: "/" }, { path: "/robots.txt" }])).toEqual(field.options);
    // A place saved before this change keeps the paths already sent.
    expect(probeOptions(field, [{ path: "/internal" }])).toEqual(["/", "/robots.txt", "/internal"]);
    expect(field.found?.note).not.toMatch(/stock-admin|internal|old-checkout/);
    expect(field.found?.options).toEqual(named);
  });
  it("answer open, refused and gone, and each one is needed", () => {
    expect(named.map((p) => replyTo(paths, { path: p })?.status)).toEqual([200, 403, 404]);
    for (const p of named) expect(replyTo(paths, { path: p })?.needed).toBe(true);
  });
  it("are judged in the pick-all exactly as the replies say", () => {
    const map = part("pickAll", "map");
    const said = (re: RegExp) => map.options.find((o) => re.test(o.text));
    expect(said(/stock-admin opens/)?.correct).toBe(true);
    expect(said(/internal is open/)?.correct).toBeFalsy();
    expect(said(/old checkout is still running/)?.correct).toBeFalsy();
    expect(replyTo(paths, { path: "/stock-admin" })?.lines.join(" ")).toMatch(/Edit prices/);
    expect(said(/change what bikes cost/)?.correct).toBe(true);
  });
  it("the comment in the response points at the open one", () => {
    expect(response.lines.find((l) => l.rule === "Hidden path")?.text).toContain(named[0]);
  });
});

describe("the checkout test", () => {
  const start = probeStart(order);
  it("starts from the real price, no coupon and a customer", () => {
    expect(start).toEqual({ unitPrice: "849.00", couponPct: "0", role: "customer" });
    expect(order.prompt).toContain("849.00");
  });
  it("trusts the price and the role, and checks the coupon", () => {
    expect(replyTo(order, { ...start, unitPrice: "1.00" })?.lines.join(" ")).toMatch(/Total: 1\.00/);
    expect(replyTo(order, { ...start, couponPct: "100" })?.status).toBe(400);
    expect(replyTo(order, { ...start, role: "staff" })?.lines.join(" ")).toMatch(/30% off/);
  });
  it("adds up the staff discount", () => {
    const total = replyTo(order, { ...start, role: "staff" })?.lines.find((l) => l.startsWith("Total: "));
    expect(total).toBe(`Total: ${(849 * 0.7).toFixed(2)}`);
  });
  it("only ever changes one value from the start", () => {
    for (const r of order.replies) {
      const changed = Object.entries(r.when).filter(([k, v]) => start[k] !== v);
      expect(changed.length, r.title).toBeLessThanOrEqual(1);
    }
    expect(order.oneAtATime).toBeTruthy();
  });
  it("gives every test order a number, and the finding lists exactly those", () => {
    const placed = order.replies.flatMap((r) => r.lines.join(" ").match(/FW-T-\d+/g) ?? []);
    expect(placed).toEqual(["FW-T-1041", "FW-T-1042", "FW-T-1043"]);
    expect(right(2)).toContain("FW-T-1042");
    expect(right(3)).toContain("FW-T-1043");
    expect(right(5)).toContain("FW-T-1041 to FW-T-1043");
    expect(right(5)).toContain("tester01");
  });
});

describe("the finding", () => {
  it("says only what was seen on screen", () => {
    const seen = [
      ...response.lines.map((l) => l.text),
      ...paths.replies.flatMap((r) => r.lines),
      ...order.replies.flatMap((r) => r.lines),
      order.prompt,
      email,
    ].join("\n");
    for (const fact of ["849.00", "1.00", "594.30", "30%", "tester01", "Trailhead 29er", "Edit prices", "robots.txt", "/stock-admin"]) {
      const inFinding = finding.slots.some((s) => s.options.some((o) => o.correct && o.text.includes(fact)));
      if (inFinding) expect(seen, fact).toContain(fact.replace("robots.txt", "Disallow"));
    }
  });
  it("never reports /internal as open in the right answers", () => {
    for (const s of finding.slots) for (const o of s.options) if (o.correct) expect(o.text).not.toMatch(/internal/);
  });
  it("has the facts it needs in the recap before stage 4", () => {
    const recap = stageRecap(ext, 3).flatMap((g) => g.items).join("\n");
    for (const fact of ["nginx/1.18.0", "Express 4.17.1", "/stock-admin", "stockKey", "FW-T-1041", "FW-T-1042", "FW-T-1043", "594.30", "change what bikes cost"]) {
      expect(recap, fact).toContain(fact);
    }
  });
});

describe("the reflection", () => {
  it("ties each question to a different Module 3 idea", () => {
    expect(new Set(ext.reflection.map((q) => q.idea)).size).toBe(5);
  });
  it("names only people and values from this job", () => {
    const all = ext.reflection.map((q) => q.q).join(" ");
    expect(all).toMatch(/Ravi/);
    expect(all).toMatch(/unitPrice to 1\.00/);
  });
});
