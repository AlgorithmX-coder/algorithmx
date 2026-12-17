import { describe, expect, it } from "vitest";
import { DEFAULT_FIRM, practisesOf, type CheckRunPractise } from "@/app/ai-cleared/engine/types";
import { buildScreens, partsOf } from "@/app/corporate-v2/player/screens";
import { keysOf, pickTargets } from "@/app/corporate-v2/modules/fluent-checkrun/logic";
import { doorPaths, inside, tagAt, TAG, wallOf, wallPieces } from "@/app/corporate-v2/modules/fluent-checkrun/plan";
import { factsFor } from "@/app/ai-fluent/toolFacts";
import { DOORS_320, FLUENT_MODULE_320, OMITTED_AT_C01, ROOMS_320 } from "./module320";

/* Module 320: export first, the simple rule, what to ask, the per-tool
 * drawings block and the key card; one answer about a drawing with a
 * superseded revision, a door missing from the schedule, a count from the
 * picture and a scaled size. Never a claim that a CAD upload works. */

const M = FLUENT_MODULE_320;
const block = M.tracks.general!;
const P = practisesOf(block)[0] as CheckRunPractise;
const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(strings) : []);
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const all = strings([M.learn, block, M.promise, M.title, M.practiseLine]).join("\n");
const doc = (id: string) => P.docs.find((d) => d.id === id)!;

describe("AI Fluent 320, Drawings and CAD files", () => {
  it("has 4 to 6 Learn screens after the intro, each one screen, ending on the key card", () => {
    expect(M.learn[0].kind).toBe("intro");
    expect(M.learn.length - 1).toBeGreaterThanOrEqual(4);
    expect(M.learn.length - 1).toBeLessThanOrEqual(6);
    expect(M.keyCards).toEqual([M.learn.length - 1]);
    expect(M.learn.map((L) => partsOf(L, DEFAULT_FIRM))).toEqual(M.learn.map(() => 1));
    const key = M.learn[M.learn.length - 1];
    if (key.kind !== "cards") throw new Error("key card");
    expect(key.cards!.map((c) => c.title)).toEqual(["Trust it with", "Never trust it with", "Who signs it off"]);
  });

  it("says plainly no maker says its tool reads CAD formats, and teaches the simple rule", () => {
    expect(all).toContain("None says its tool reads DWG, DXF, RVT, IFC, STEP or STL");
    expect(all).toMatch(/Use the issued PDF/);
    /* the issued PDF, never "export it yourself"; Google publishes no upload list, so none is claimed */
    expect(all).not.toMatch(/export (it|the sheet|one sheet) from the CAD file/i);
    expect(all).not.toMatch(/upload lists?/i);
    expect(all).toMatch(/ask the (sender|client) for the issued PDF/i);
    /* CSV over Excel, because Claude needs two settings on for Excel */
    expect(all).toContain("Claude reads Excel files only with code execution and file creation turned on");
    /* the Revit server: read-only first, ask IT, and "work on a copy" marked as our advice */
    expect(all).toMatch(/Revit server is a technical preview: start read-only, and ask IT first\. Our advice: work on a copy/);
    /* the research figure says which models it tested */
    /* only what the paper's abstract says, and no figure turned into a share of plans */
    expect(all).toContain("One test, not a rule. Researchers tested AI models on 120 floor plans in January 2026. Counting doors and windows reliably was still unsolved, often 0.40 to 0.55 accuracy.");
    expect(all).not.toMatch(/0\.39|0\.34|per cent of plans|AECFoundry|UNSW/);
    expect(all).toContain("AECV-Bench, January 2026, abstract");
    /* the extra jobs card warns about changes nobody clouded */
    expect(all).toMatch(/miss a change nobody clouded/);
    /* "tick every tag off yourself" in Learn 4 and on the key card, not on the trust list */
    const key = M.learn[M.learn.length - 1];
    if (key.kind !== "cards") throw new Error("key");
    const card = (t: string) => key.cards!.find((c) => c.title === t)!.body;
    expect(card("Who signs it off")).toContain("use its list as a start, then tick every tag off yourself");
    expect(card("Trust it with")).not.toMatch(/differences|compar/i);
    const ask = M.learn.find((L) => L.kind === "cards" && L.eyebrow.includes("what to ask"));
    if (!ask || ask.kind !== "cards") throw new Error("ask");
    expect(ask.cards!.find((c) => c.title === "Compare, do not count")!.body).toContain("Use its list as a start, then tick every tag off yourself");
    const rule = M.learn.find((L) => L.kind === "cards" && L.eyebrow.includes("simple rule"));
    if (!rule || rule.kind !== "cards") throw new Error("rule");
    expect(rule.heading).toBe("Words yes, tables yes, counts from schedules only, measurements no.");
    expect(rule.lead).toMatch(/calculation is checked somewhere else/);
  });

  it("never claims a CAD file can be uploaded and read", () => {
    const tf = M.learn.find((L) => L.kind === "toolFacts");
    expect(tf && tf.kind === "toolFacts" && tf.topics).toEqual(["drawings"]);
    for (const t of ["copilot", "chatgpt", "claude", "gemini"] as const) {
      const lines = factsFor(t, ["drawings"]);
      expect(lines.length, t).toBeGreaterThanOrEqual(1);
      for (const f of lines) expect(f.detail, f.feature).not.toMatch(/(reads|opens|supports) (DWG|DXF|RVT|IFC|STEP|STL)/);
    }
    expect(all).not.toMatch(/(upload|drop) (a|the|your) \.?dwg (and|to) (read|get)/i);
  });

  it("keeps every card to about 60 words, and never repeats its own heading", () => {
    for (const L of M.learn) {
      if (L.kind !== "cards") continue;
      for (const c of L.cards ?? []) {
        expect(words(c.body), c.title).toBeLessThanOrEqual(60);
        expect(c.body.toLowerCase().startsWith(c.title.toLowerCase()), c.title).toBe(false);
      }
    }
  });

  it("plants the traps from note 07: old revision, a door missing from the schedule, a picture count, a scaled size", () => {
    const answer = doc("reply").lines!;
    /* the answer read C01; the register says A-101 is at C02 */
    expect(answer.find((l) => l.key === "rev")!.text).toContain("Revision C01");
    expect(doc("register").table!.rows.find((r) => r.key === "A-101")!.cells[2]).toBe("C02");
    /* the sheet has 17 tags; the schedule (issued at C01) has 16; the answer counted 13 */
    const tags = doc("sheet").chips!.items.map((c) => c.key);
    const scheduled = doc("schedule").table!.rows.map((r) => r.cells[0]);
    expect(tags).toHaveLength(17);
    expect(scheduled).toHaveLength(16);
    expect(tags.filter((t) => !scheduled.includes(t))).toEqual(P.steps[2].pick!.right);
    expect(doc("schedule").meta).toContain("C01");
    expect(answer.find((l) => l.key === "count")!.text).toContain("13 doors");
    /* the counts in the explanation and the choices match the data */
    const count = P.steps.find((x) => x.id === "count")!;
    expect(count.title).toContain("13");
    expect(count.task).toContain(`D01 to ${tags[tags.length - 1]}`);
    expect(count.why).toContain(`${tags.length} doors at C02`);
    expect(count.why).toContain(`The schedule has ${scheduled.length}`);
    expect(all).not.toMatch(/D01 to D1[0-6]\b/);
    expect(doc("sheet").plan!.alt).toContain(`D01 to ${tags[tags.length - 1]}`);
    const signStep = P.steps.find((x) => x.id === "sign")!.choose!;
    const sign = signStep.options.map((o) => o.text + " " + o.why).join(" ");
    expect(sign).toContain("13 doors");
    expect(sign).toContain(`Order ${scheduled.length} doors`);
    expect(sign).toContain(OMITTED_AT_C01);
    /* the right call: hold the order, raise an RFI for the reissue, then check every row */
    const right = signStep.options.find((o) => o.right)!;
    expect(right.text).toMatch(/^Hold the order, raise an RFI for A-601 reissued at C02, then check every row/);
    expect(right.why).toMatch(/check every row/);
    /* both orders are named: doors for the joinery, the corridor for the floor finish */
    expect(P.prompt).toMatch(/doors for the joinery order and the corridor width for the floor-finish order/);
    /* the corridor: scaled 1,500 against a figured 1800 on a do-not-scale sheet */
    expect(answer.find((l) => l.key === "dim")!.text).toMatch(/1,500 mm.*measured/);
    const notes = doc("sheet").lines!.map((l) => l.text).join(" ");
    expect(notes).toMatch(/DO NOT SCALE/);
    expect(notes).toMatch(/1800 clear/);
    expect(doc("sheet").plan!.dims.some((d) => d.text === "1800")).toBe(true);
    /* the revision note does not give the missing door away */
    expect(notes).not.toContain(OMITTED_AT_C01);
    expect(strings(doc("sheet").plan!.titleBlock)).not.toContain(OMITTED_AT_C01);
    /* every right pick exists, and every pick has the whole file to choose from */
    for (const st of P.steps) if (st.pick) {
      for (const k of st.pick.right) expect(keysOf(doc(st.pick.doc)), st.id).toContain(k);
      expect(pickTargets(P, st).length, st.id).toBeGreaterThan(3);
    }
    for (const st of P.steps) if (st.choose) expect(st.choose.options.filter((o) => o.right), st.id).toHaveLength(1);
  });

  it("draws the sheet, the tag list and the schedule from one list of doors, differing by the one planned door", () => {
    const sheet = doc("sheet");
    const plan = sheet.plan!;
    const onSheet = plan.doors.map((d) => d.tag);
    expect(onSheet).toEqual(DOORS_320.map((d) => d.tag));
    expect(sheet.chips!.items.map((c) => c.key)).toEqual(onSheet);
    expect(new Set(onSheet).size).toBe(onSheet.length);
    expect(onSheet).toHaveLength(17);
    /* tags run D01 upwards with no gap on the sheet */
    expect(onSheet).toEqual(onSheet.map((_, i) => `D${String(i + 1).padStart(2, "0")}`));
    /* the schedule misses exactly the one door, and agrees on every other */
    const rows = doc("schedule").table!.rows;
    const missing = DOORS_320.filter((d) => !rows.some((r) => r.cells[0] === d.tag));
    expect(missing.map((d) => d.tag)).toEqual([OMITTED_AT_C01]);
    expect(rows).toHaveLength(DOORS_320.length - 1);
    expect(doc("schedule").table!.columns).toEqual(["Door", "Room", "Type", "Leaf width (mm)", "Fire rating"]);
    for (const r of rows) {
      const d = DOORS_320.find((x) => x.tag === r.cells[0])!;
      expect(r.cells[1], d.tag).toBe(d.room);
      /* a pair reads "2 x 900", never its overall width */
      expect(r.cells[3], d.tag).toBe(d.leaves === 2 ? `2 x ${d.leaf}` : String(d.leaf));
      expect(d.width, d.tag).toBe(d.leaves * d.leaf);
      expect(r.cells[4], d.tag).toBe(d.fire);
    }
    /* the schedule's tail lines */
    expect(doc("schedule").tail!.map((l) => l.text)).toEqual(["Extract: full schedule and specification apply.", "Confirm structural openings on site before manufacture."]);
  });

  it("gives the schedule its own number and revision, A-601 C01, everywhere it is named", () => {
    const reg = doc("register").table!.rows.find((r) => r.key === "A-601")!;
    expect(reg.cells.slice(0, 3)).toEqual(["A-601", "Door schedule", "C01"]);
    expect(doc("schedule").title).toBe("A-601 Door schedule, Revision C01");
    expect(doc("schedule").tab).toBe("A-601 C01.csv");
    expect(doc("folder").table!.rows.find((r) => r.key === "csv")!.cells[0]).toBe("A-601 Door schedule C01.csv");
    /* its issue date agrees with the register, and it came from the model at A-101 C01 */
    expect(doc("schedule").meta).toContain(reg.cells[3]);
    expect(doc("folder").table!.rows.find((r) => r.key === "csv")!.cells[2]).toBe(reg.cells[3]);
  });

  it("adds a self-closing cross-corridor fire doorset midway along the corridor, on the sheet and in the schedule", () => {
    const plan = doc("sheet").plan!;
    const cross = DOORS_320.filter((d) => d.room === "Corridor" && !d.ext);
    expect(cross).toHaveLength(1);
    const d = cross[0];
    expect(d.fire).toBe("FD20S");
    expect(d.leaves).toBe(2);
    expect(d.both).toBe(true);
    expect(d.wall).toBe("v");
    /* across the corridor, about midway along it */
    const c = ROOMS_320.Corridor;
    expect(d.y).toBe(c.y + c.h / 2);
    expect(Math.abs(d.x - (c.x + c.w / 2))).toBeLessThan(c.w * 0.1);
    const row = doc("schedule").table!.rows.find((r) => r.cells[0] === d.tag)!;
    expect(row.cells[2]).toBe("Double, cross-corridor, self-closing");
    expect(row.cells[3]).toBe("2 x 900");
    expect(doc("sheet").chips!.items.map((x) => x.key)).toContain(d.tag);
    expect(doorPaths(d, wallOf(plan.walls, d)!.t)).toHaveLength(4);
  });

  it("swings no door into the corridor's escape width, and gives every leaf a sensible clear width", () => {
    const plan = doc("sheet").plan!;
    const c = ROOMS_320.Corridor;
    const overlaps = (a0: number, a1: number, b0: number, b1: number) => Math.min(a1, b1) > Math.max(a0, b0);
    for (const d of DOORS_320) {
      if (d.room === "Corridor") continue;
      const t = wallOf(plan.walls, d)!.t;
      const face = d.swing * (t / 2);
      /* the area the leaves sweep: along the opening, and out from the wall face by one leaf */
      const [v0, v1] = [face, face + d.swing * d.leaf].sort((p, q) => p - q);
      const [u0, u1] = [-d.width / 2, d.width / 2];
      const box = d.wall === "h" ? { x0: d.x + u0, x1: d.x + u1, y0: d.y + v0, y1: d.y + v1 } : { x0: d.x + v0, x1: d.x + v1, y0: d.y + u0, y1: d.y + u1 };
      expect(overlaps(box.x0, box.x1, c.x, c.x + c.w) && overlaps(box.y0, box.y1, c.y, c.y + c.h), d.tag).toBe(false);
    }
    /* the hall door opens towards the corridor from its recess; the accessible WC door opens outwards */
    const d03 = DOORS_320.find((d) => d.tag === "D03")!;
    expect(d03.y).toBeLessThan(c.y);
    expect(d03.swing).toBe(1);
    const d11 = DOORS_320.find((d) => d.tag === "D11")!;
    expect(d11.room).toBe("Accessible WC");
    expect(d11.swing).toBe(-1);
    expect(d11.y).toBeGreaterThan(c.y + c.h);
    /* rule of thumb, not a Part M check: clear width is about the leaf less 100.
     * Inside, 800 clear; public external doors and the accessible WC, 1000 clear
     * on the leaf (the plant room door is not a public way in). */
    for (const d of DOORS_320) {
      const clear = d.leaf - 100;
      expect(clear, d.tag).toBeGreaterThanOrEqual(800);
      if (d.ext && d.room !== "Plant") expect(clear, d.tag).toBeGreaterThanOrEqual(1000);
    }
    expect(d11.leaf).toBeGreaterThanOrEqual(1000);
  });

  it("makes the added door a real store door, and the sheet a believable general arrangement", () => {
    const plan = doc("sheet").plan!;
    const added = DOORS_320.find((d) => d.tag === OMITTED_AT_C01)!;
    expect(added.room).toBe("Store");
    expect(doc("register").table!.rows.find((r) => r.key === "A-101")!.cells[4]).toBe("Store layout revised");
    expect(doc("sheet").lines!.map((l) => l.text).join(" ")).toContain("C02: store layout revised");
    /* the store has its door from the kitchen as well, so the revision note alone does not name the tag */
    expect(DOORS_320.filter((d) => d.room === "Store").length).toBe(2);
    /* external doors: the main entrance and fire exits, the hall's opening outwards */
    const ext = DOORS_320.filter((d) => d.ext);
    expect(ext.filter((d) => d.room === "Main hall").length).toBeGreaterThanOrEqual(2);
    expect(ext.some((d) => d.room === "Lobby")).toBe(true);
    for (const d of ext.filter((x) => x.room === "Main hall")) expect(d.swing, d.tag).toBe(-1);
    /* the hall opens onto the corridor once, not a row of doors */
    expect(DOORS_320.filter((d) => d.room === "Main hall" && !d.ext)).toHaveLength(1);
    /* the corridor really is 1800 clear between the faces of its walls */
    expect(ROOMS_320.Corridor.h).toBe(1800);
    const c = ROOMS_320.Corridor;
    const north = plan.walls.filter((w) => !w.ext && w.y1 === w.y2 && w.y1 + w.t / 2 === c.y);
    const south = plan.walls.filter((w) => !w.ext && w.y1 === w.y2 && w.y1 - w.t / 2 === c.y + c.h);
    expect(north.length).toBeGreaterThanOrEqual(2);
    expect(south.length).toBeGreaterThanOrEqual(2);
    expect(south[0].y1 - north[0].y1 - north[0].t).toBe(1800);
    /* each side runs the building's length, broken only by its recess */
    for (const side of [north, south]) {
      expect(Math.min(...side.map((w) => w.x1))).toBe(0);
      expect(Math.max(...side.map((w) => w.x2))).toBe(30000);
    }
    expect(doc("sheet").plan!.dims.find((d) => d.text === "1800")!.y2 - doc("sheet").plan!.dims.find((d) => d.text === "1800")!.y1).toBe(1800);
    /* the rest of a drawing */
    expect(plan.walls.filter((w) => w.ext)).toHaveLength(4);
    expect(plan.windows.length).toBeGreaterThanOrEqual(8);
    expect(plan.grids.map((g) => g.label)).toEqual(["1", "2", "3", "4", "5", "6", "A", "B"]);
    const tb = Object.fromEntries(plan.titleBlock.rows.map((r) => [r.label, r.value]));
    for (const k of ["Sheet", "Title", "Revision", "Date", "Scale", "Status"]) expect(tb[k], k).toBeTruthy();
    expect(tb.Revision).toBe("C02");
    expect(plan.titleBlock.revisions[0][0]).toBe("C02");
    /* a joinery order comes from a construction issue: A-101 is C02,
     * status Construction, and no preliminary revision is left but P01 */
    expect(tb.Status).toBe("Construction");
    expect(plan.titleBlock.revisions.map((r) => r[0])).toEqual(["C02", "C01", "P01"]);
    expect(all).not.toMatch(/\bP0[2-9]\b/);
    for (const r of doc("register").table!.rows) expect(r.cells[2], r.cells[0]).toMatch(/^C0\d$/);
    expect(doc("folder").table!.rows.map((r) => r.cells[0]).filter((n) => n.endsWith(".pdf"))).toEqual(["A-101 Ground floor plan C01.pdf", "A-101 Ground floor plan C02.pdf"]);
    /* the sheet tab, title, note and register agree on C02; the answer and schedule on C01 */
    expect(doc("sheet").tab).toContain("C02");
    expect(doc("sheet").title).toContain("Revision C02");
    expect(doc("register").table!.rows.find((r) => r.key === "A-101")!.cells.slice(2)).toEqual([tb.Revision, tb.Date, plan.titleBlock.revisions[0][2]]);
    expect(doc("schedule").meta).toContain(`${plan.titleBlock.revisions[1][1]} from the model at A-101 Revision C01`);
  });

  it("puts every door in a wall, and every tag beside its own door inside the room it serves", () => {
    const plan = doc("sheet").plan!;
    for (const d of DOORS_320) {
      const w = wallOf(plan.walls, d);
      expect(w, d.tag).toBeTruthy();
      /* the opening is really cut: no wall piece covers its centre */
      const pieces = plan.walls.flatMap((x) => wallPieces(x, [...plan.doors, ...plan.windows]));
      expect(pieces.some((r) => inside(d, r)), d.tag).toBe(false);
      expect(doorPaths(d, w!.t)).toHaveLength(d.leaves * (d.both ? 2 : 1));
      const c = tagAt(d, w!.t);
      const room = ROOMS_320[d.room];
      /* the whole tag is inside its room */
      for (const p of [{ x: c.x - TAG.w / 2, y: c.y - TAG.h / 2 }, { x: c.x + TAG.w / 2, y: c.y + TAG.h / 2 }]) expect(inside(p, room), d.tag).toBe(true);
      /* and close to its door: nearer to it than to any other */
      const dist = (o: { x: number; y: number }) => Math.hypot(o.x - c.x, o.y - c.y);
      const nearest = [...DOORS_320].sort((a, b) => dist(a) - dist(b))[0];
      expect(nearest.tag, d.tag).toBe(d.tag);
      expect(dist(d), d.tag).toBeLessThan(2200);
    }
    for (const o of plan.windows) expect(wallOf(plan.walls, o), `window at ${o.x},${o.y}`).toBeTruthy();
  });

  it("proves with five items, options of similar length, the right one not always the longest or first", () => {
    expect(block.prove).toHaveLength(5);
    let longest = 0;
    const answers = new Set<number>();
    for (const q of block.prove) {
      if (q.kind !== "choose") continue;
      const lens = q.options.map((o) => o.length);
      expect(Math.max(...lens) / Math.min(...lens), q.stem).toBeLessThan(1.45);
      if (q.options[q.answer].length === Math.max(...lens)) longest++;
      answers.add(q.answer);
    }
    expect(longest).toBeLessThan(block.prove.length);
    expect(answers.size).toBeGreaterThan(1);
  });

  it("builds on the player: Learn, one practice, five Prove items", () => {
    const screens = buildScreens(M, practisesOf(block), 5, DEFAULT_FIRM);
    expect(screens.filter((s) => s.kind === "practise")).toHaveLength(1);
    expect(screens.filter((s) => s.kind === "prove")).toHaveLength(5);
  });

  it("keeps the house rules, its own company, and no library number", () => {
    expect(all.includes(String.fromCharCode(0x2014)), "no em-dash").toBe(false);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toContain(String.fromCharCode(92));
    expect(all).not.toMatch(/your firm|rubric|Marlow Fenwick|Core \d of/i);
    /* learner-facing text only: the plan has a room at x 320 */
    expect(all).not.toMatch(/\b320\b/);
    expect(all).not.toMatch(/saves? (an|\d+) (hour|minute)/i);
    /* a contractor: it places the joinery and floor-finish orders */
    expect(M.sim?.company).toBe("Quenby Tolland Construction");
  });
});
