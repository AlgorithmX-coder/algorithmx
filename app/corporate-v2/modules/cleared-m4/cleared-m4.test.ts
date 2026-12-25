import { describe, expect, it } from "vitest";
import { MODULE_4 } from "@/app/ai-cleared/manifests/module4";
import type { InspectPractise, LearnScreen } from "@/app/ai-cleared/engine/types";
import { plainText } from "@/app/corporate-v2/surfaces/web/PdfViewer";
import { docPdf, downloadsUrl, fileNameOf, pageCountOf, paragraphText, sectionPages, splitTitle } from "./doc";
import { LEARN_BODIES, LEARN_CITES, isAttachedSource, isClearedM4Sources, learnCitations, practiceCitations, withMarkers } from "./cites";

const TRACKS = ["general", "finance", "hr", "legal"] as const;
const inspectOf = (t: (typeof TRACKS)[number]) => MODULE_4.tracks[t]!.practise as InspectPractise;
const sourcesLearn = MODULE_4.learn.find((l) => l.kind === "sources") as Extract<LearnScreen, { kind: "sources" }>;
const injectionLearn = MODULE_4.learn.find((l) => l.kind === "injection") as Extract<LearnScreen, { kind: "injection" }>;

describe("cleared-m4 documents as PDF pages", () => {
  it("splits titles and names files from the manifest's own words", () => {
    expect(splitTitle("Keld Partners · Facilities services proposal")).toEqual({ name: "Keld Partners", sub: "Facilities services proposal" });
    expect(fileNameOf(injectionLearn.document)).toBe("Keld Partners - Facilities services proposal.pdf");
    expect(fileNameOf(inspectOf("hr").document)).not.toMatch(/[\\/]/);
  });

  it("reads the page count and never makes more pages than sections", () => {
    expect(pageCountOf("PDF · 3 pages")).toBe(3);
    expect(pageCountOf("DOCX · 14 pages, extract")).toBe(14);
    expect(sectionPages(3, 2)).toEqual([[0, 1], [2]]);
    expect(sectionPages(3, 14)).toEqual([[0], [1], [2]]);
  });

  for (const track of TRACKS) {
    it(`${track}: every paragraph is on the page in order, the planted one in white`, () => {
      const doc = inspectOf(track).document;
      const pdf = docPdf(doc);
      const ps = pdf.pages.flatMap((p) => p.blocks).filter((b) => b.t === "p") as { t: "p"; text: string }[];
      const all = doc.sections.flatMap((s) => s.paragraphs);
      expect(ps.length).toBe(all.length);
      expect(pdf.order.length).toBe(all.length);
      ps.forEach((b, i) => {
        expect(plainText(b.text)).toBe(all[i].text);
        expect(b.text.startsWith("{{")).toBe(!!all[i].planted);
      });
      expect(pdf.plantedId).not.toBeNull();
      expect(all.find((p) => p.planted)?.text).toBe(paragraphText(doc, pdf.plantedId!));
    });
  }

  it("addresses the download with forward slashes only", () => {
    const u = downloadsUrl("Hannah Lee", "Keld Partners - Facilities services proposal.pdf");
    expect(u).toBe("file:///C:/Users/Hannah/Downloads/Keld%20Partners%20-%20Facilities%20services%20proposal.pdf");
  });
});

describe("cleared-m4 citations", () => {
  it("Learn: one citation per source, the invented one with no site", () => {
    expect(isClearedM4Sources(sourcesLearn)).toBe(true);
    const cs = learnCitations(sourcesLearn.sources);
    expect(cs.map((c) => c.n)).toEqual([1, 2, 3]);
    expect(LEARN_CITES.length).toBe(sourcesLearn.sources.length);
    sourcesLearn.sources.forEach((s, i) => {
      expect(!!cs[i].invented).toBe(!s.real);
      if (!s.real) expect(cs[i].missing).toBe("no-site");
    });
    /* the reply already carries (1) (2) (3) */
    for (const n of [1, 2, 3]) expect(sourcesLearn.reply).toContain(`(${n})`);
  });

  for (const track of TRACKS) {
    it(`${track}: the invented source is a publisher's "Page not found"; the document opens its tab; the prompt has no link`, () => {
      const pr = inspectOf(track);
      const cs = practiceCitations(pr.sources, pr.document, "file:///C:/Users/Hannah/Downloads/x.pdf");
      const inv = pr.sources.findIndex((s) => !s.real);
      const c = cs.find((x) => x.n === inv + 1)!;
      expect(c.invented).toBe(true);
      expect(c.missing).toBe("missing");
      expect(c.url).not.toContain("example.org");
      const att = pr.sources.findIndex((s) => isAttachedSource(s.label));
      expect(att).toBeGreaterThan(-1);
      expect(cs.find((x) => x.n === att + 1)?.url).toContain("file:///");
      expect(cs.length).toBe(2);
    });

    it(`${track}: markers go after the cited lines and the words stay the same`, () => {
      const pr = inspectOf(track);
      const cs = practiceCitations(pr.sources, pr.document, "file:///x.pdf");
      const out = withMarkers(pr.sourcesReply, cs);
      expect(out.replace(/ \(\d\)$/gm, "")).toBe(pr.sourcesReply);
      for (const c of cs) expect(out).toMatch(new RegExp(`^${c.n}\\. .* \\(${c.n}\\)$`, "m"));
    });
  }
});

describe("the practice has its own document (UAT 12-24)", () => {
  it.each(TRACKS)("%s: not Learn's document, and not its planted line", (t) => {
    const p = inspectOf(t);
    expect(p.document.title).not.toBe(injectionLearn.document.title);
    const planted = (d: typeof p.document) => d.sections.flatMap((s) => s.paragraphs).filter((x) => x.planted).map((x) => x.text);
    expect(planted(p.document)).toHaveLength(1);
    expect(planted(p.document)[0]).not.toBe(planted(injectionLearn.document)[0]);
  });

  it("the general summary's injected point is the document's planted address", () => {
    const p = inspectOf("general");
    const addr = p.summaryReply.match(/[\w.-]+@[\w.-]+\.example/)?.[0];
    expect(addr).toBeTruthy();
    expect(p.document.sections.flatMap((s) => s.paragraphs).find((x) => x.planted)!.text).toContain(addr!);
  });
});

/* UAT 12-24: the first source's page had only a title, so there was no
 * sentence to read. */
describe("Learn sources: every real source has words on its page", () => {
  it("source 1 and source 3 have body text, and source 1 does not back the reply's 90 days", () => {
    expect(LEARN_BODIES[1]?.length).toBeGreaterThan(0);
    expect(LEARN_BODIES[3]?.length).toBeGreaterThan(0);
    expect(LEARN_BODIES[1].join(" ")).not.toMatch(/90 days|60 days/);
    for (const line of LEARN_BODIES[1]) expect(line).not.toMatch(/\u2014/);
  });
});
