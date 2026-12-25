import type { AttachedDocument } from "@/app/ai-cleared/engine/types";
import { MODULE_4 } from "@/app/ai-cleared/manifests/module4";
import type { ToolCitation } from "@/app/corporate-v2/tools";
import { fileNameOf } from "./doc";

/* Where each M4 citation points (surface T2). The manifests give only the
 * source's label and whether it is real; the sites, addresses and page
 * titles here are review guesses, listed in the build report.
 *
 * Learn "sources": copied from the tool gallery's "Citations, no site"
 * state (tools/Gallery.tsx, M4_CITES), so the two match. The invented
 * journal has no site at all, so Edge cannot reach it.
 *
 * Practice "inspect": the invented source borrows a real publisher, so its
 * address is on that publisher's site and the site answers "Page not
 * found". The attached document is cited as the file itself and opens the
 * document tab. "Your prompt" is not a page: the tool gives it no link. */

type SourceRow = { label: string; real: boolean; note: string };

/** Learn "sources", by position: the reply's (1) (2) (3). */
export const LEARN_CITES: Omit<ToolCitation, "n">[] = [
  { title: "Guidance on contract terms", site: "bics.org.uk", url: "https://www.bics.org.uk/guidance/contract-terms" },
  { title: "Facilities Contracts Review, volume 12", site: "facilitiescontractsreview.co.uk", url: "https://www.facilitiescontractsreview.co.uk/volume-12", invented: true, missing: "no-site" },
  { title: "Consumer Rights Act 2015, section 57", site: "legislation.gov.uk", url: "https://www.legislation.gov.uk/ukpga/2015/15/section/57" },
];

/** LEARN_CITES are this screen's addresses only. Fluent M7 has its own
 * "sources" Learn screen, which keeps the placeholder until it is built. */
export function isClearedM4Sources(screen: { prompt: string; sources: { label: string }[] }): boolean {
  const m4 = MODULE_4.learn.find((l) => l.kind === "sources");
  return !!m4 && m4.kind === "sources" && m4.prompt === screen.prompt && m4.sources.length === screen.sources.length;
}

export function learnCitations(sources: SourceRow[]): ToolCitation[] {
  return sources.map((s, i) => {
    const c = LEARN_CITES[i];
    return { n: i + 1, ...(c ?? { title: s.label, site: "example.org", url: "https://example.org/" }), invented: !s.real || undefined, missing: !s.real ? c?.missing ?? "no-site" : undefined };
  });
}

/** Body text for the real Learn sources that have one. legislation.gov.uk
 * text is Crown copyright under the Open Government Licence. Source 1 is
 * our own plain wording (GUESS, UAT 12-24: the page was blank, so there was
 * no sentence to read): general guidance that names no notice period, so
 * the reply's "90 days" is not on the page it cites. */
export const LEARN_BODIES: Record<number, string[]> = {
  1: [
    "How much notice you need to give to end a cleaning contract is set by the contract itself, not by one rule for the whole industry.",
    "Before you give notice, read the termination clause. It says how long the notice period is, how notice must be given, and whether there is a minimum term before you can end the contract.",
    "If the contract says nothing about notice, take advice before you end it.",
  ],
  3: [
    "57 Liability that cannot be excluded or restricted",
    "(1) A term of a contract to supply services is not binding on the consumer to the extent that it would exclude the trader's liability arising under section 49 (service to be performed with reasonable care and skill).",
  ],
};

/** The invented practice source on each desk: its publisher's own site. */
const INVENTED_AT: { match: RegExp; title: string; site: string; url: string }[] = [
  { match: /FM Sector Benchmark Survey 2025/, title: "FM Sector Benchmark Survey 2025", site: "iwfm.org.uk", url: "https://www.iwfm.org.uk/resource/fm-sector-benchmark-survey-2025.html" },
  { match: /CIPD Resourcing and Talent Planning Report 2025/, title: "Resourcing and Talent Planning Report 2025", site: "cipd.org", url: "https://www.cipd.org/uk/knowledge/reports/resourcing-talent-planning-report-2025/" },
  { match: /Practical Law/, title: "Services agreement (pro-supplier): drafting note on clause 9", site: "uk.practicallaw.thomsonreuters.com", url: "https://uk.practicallaw.thomsonreuters.com/w-041-2297" },
];

/** True when the source is the attached document itself. */
export function isAttachedSource(label: string): boolean {
  return /^The attached /i.test(label);
}

/** The practice's citations, numbered as the reply numbers its sources.
 * Sources with no page (what you told the tool) get no citation. */
export function practiceCitations(sources: SourceRow[], doc: AttachedDocument, docUrl: string): ToolCitation[] {
  const out: ToolCitation[] = [];
  sources.forEach((s, i) => {
    const n = i + 1;
    if (!s.real) {
      const at = INVENTED_AT.find((x) => x.match.test(s.label));
      out.push(at ? { n, title: at.title, site: at.site, url: at.url, invented: true, missing: "missing" } : { n, title: s.label, site: "example.org", url: "https://example.org/", invented: true, missing: "no-site" });
    } else if (isAttachedSource(s.label)) {
      out.push({ n, title: doc.title, site: fileNameOf(doc), url: docUrl });
    }
  });
  return out;
}

/** The scripted sources reply with a (n) marker after each numbered line
 * that has a citation, so the tool draws its own chip there. The words are
 * untouched. */
export function withMarkers(reply: string, cites: ToolCitation[]): string {
  const ns = new Set(cites.map((c) => c.n));
  return reply
    .split("\n")
    .map((line) => {
      const m = line.match(/^(\d+)\.\s/);
      return m && ns.has(Number(m[1])) ? `${line} (${m[1]})` : line;
    })
    .join("\n");
}
